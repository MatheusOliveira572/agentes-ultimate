// Casos do vigia das fontes com a comparação do GitHub cortada (300 arquivos ou mais), da exceção por arquivo no --diff e do
// commit da linha de crédito no validar (revisão docs/revisoes/fontes-2026-11-11.md: A-1, M-1 e b-3). Chamado pelo
// scripts/testar-hooks.js; sozinho: node scripts/testar-vigia.js. A API e o texto bruto são simulados: nenhum caso usa a rede.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

function testarVigia({ caso, tmp, RAIZ, validarCopia }) {
  const plug = path.join(tmp, 'plugin-vigia-cortada'); fs.mkdirSync(path.join(plug, 'hooks'), { recursive: true }); fs.mkdirSync(path.join(plug, 'fontes'), { recursive: true });
  const casa = path.join(tmp, 'casa-vigia-cortada'); fs.mkdirSync(casa, { recursive: true });
  if (fs.existsSync(path.join(RAIZ, 'hooks', 'vigia-fontes.js'))) fs.copyFileSync(path.join(RAIZ, 'hooks', 'vigia-fontes.js'), path.join(plug, 'hooks', 'vigia-fontes.js'));
  const nov = path.join(plug, 'fontes', 'novidades.md');
  const lerNov = () => (fs.existsSync(nov) ? fs.readFileSync(nov, 'utf8') : '');
  let n = 0;
  const simular = (tabela) => { const f = path.join(tmp, `api-cortada-${n++}.json`); fs.writeFileSync(f, JSON.stringify(tabela)); return f; };
  const roda = (args, sim, reg) => {
    fs.writeFileSync(path.join(plug, 'fontes', 'fontes.json'), JSON.stringify(reg));
    const r = spawnSync(process.execPath, [path.join(plug, 'hooks', 'vigia-fontes.js'), ...args], { windowsHide: true, encoding: 'utf8', cwd: plug, env: { ...process.env, HOME: casa, USERPROFILE: casa, AGENTES_ULTIMATE_SEM_VIGIA: '', AGENTES_ULTIMATE_VIGIA_SIMULAR: sim } });
    return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
  };

  // O caso da revisão: impeccable de 24aa254 a b4bff16, 812 arquivos mudados (a API lista só 300, nenhum nosso) e 3 dos nossos mudados.
  const BASE = '24aa2547f1d80e8d0edd767d9b76bc0bb65a3b6b';
  const REPO = 'pbakaus/impeccable';
  const mudados = ['skill/reference/critique.md', 'skill/SKILL.src.md', 'skill/agents/impeccable-finish-reviewer.md'];
  const iguais = ['skill/reference/typography.md', 'skill/reference/color-and-contrast.md'];
  const regI = { fontes: [{ repo: REPO, licenca: 'Apache-2.0', branch: 'main', pasta: 'pbakaus-impeccable', commit_usado: 'e'.repeat(40), ultimo_conferido: BASE, conferido_em: '2026-11-02', vigiar: true,
    arquivos: [...mudados, ...iguais].map((o) => ({ origem: o, destino: `conhecimento/design/${path.basename(o)}` })) }] };
  const outros = Array.from({ length: 300 }, (_, i) => `site/pagina-${i}.html`);
  const sha = (s) => crypto.createHash('sha1').update(s).digest('hex');
  const arvore = (versao, cortadaArvore) => ({ sha: sha(versao), truncated: !!cortadaArvore, tree: [...mudados, ...iguais, ...outros].map((p) => {
    const conteudo = mudados.includes(p) || outros.includes(p) ? p + versao : p;
    return { path: p, type: 'blob', sha: sha(conteudo), size: conteudo.length };
  }).concat([{ path: 'skill', type: 'tree', sha: sha('pasta' + versao) }]) });
  const raw = (ref, p) => `https://raw.githubusercontent.com/${REPO}/${ref}/${p}`;
  const api = ({ semLista, arvoreCortada } = {}) => {
    const t = {
      [`/repos/${REPO}`]: { status: 200, body: { license: { spdx_id: 'Apache-2.0' }, default_branch: 'main' } },
      [`/repos/${REPO}/compare/${BASE}...main`]: { status: 200, body: { ahead_by: 247, commits: [{ sha: 'b4bff1626c344067788c2679f048a20057c7cc5a', commit: { message: 'personas do PRODUCT.md' } }],
        ...(semLista ? {} : { files: outros.map((f) => ({ filename: f, status: 'modified' })) }) } },
      [`/repos/${REPO}/git/trees/${BASE}?recursive=1`]: { status: 200, body: arvore('antes') },
      [`/repos/${REPO}/git/trees/main?recursive=1`]: { status: 200, body: arvore('depois', arvoreCortada) },
      [`/repos/${REPO}/releases?per_page=5`]: { status: 200, body: [] },
    };
    for (const p of mudados) { t[raw(BASE, p)] = { status: 200, body: `# ${p}\nlinha igual\nlinha velha\nfim\n` }; t[raw('main', p)] = { status: 200, body: `# ${p}\nlinha igual\nREPORTS OFF\nfim\n` }; }
    return simular(t);
  };
  const tem = (t, lista) => lista.every((o) => t.includes(o));
  const nenhum = (t, lista) => lista.every((o) => !t.includes(o));

  fs.rmSync(nov, { force: true });
  let r = roda(['--agora'], api(), regI);
  let t = lerNov();
  caso('A-1 vigia: comparação cortada (300 arquivos, nenhum nosso) → confere arquivo por arquivo e avisa os 3 que mudaram, não os iguais',
    r.code === 0 && tem(t, mudados.map((o) => o + ' → ')) && nenhum(t, iguais) && /veio cortada/.test(t) && !/Nenhum arquivo que usamos mudou/.test(t), t.slice(0, 600) || 'sem novidades.md');
  fs.rmSync(nov, { force: true });
  r = roda(['--agora'], api({ semLista: true }), regI);
  t = lerNov();
  caso('A-1 vigia: comparação sem a lista de arquivos → também confere arquivo por arquivo (3 mudados)', r.code === 0 && tem(t, mudados.map((o) => o + ' → ')) && nenhum(t, iguais), t.slice(0, 600) || 'sem novidades.md');
  fs.rmSync(nov, { force: true });
  r = roda(['--agora'], api({ arvoreCortada: true }), regI);
  t = lerNov();
  caso('A-1 vigia: comparação e árvore cortadas → avisa todos os arquivos que usamos, para conferir à mão',
    r.code === 0 && tem(t, [...mudados, ...iguais].map((o) => o + ' → ')) && /confira um a um/.test(t), t.slice(0, 600) || 'sem novidades.md');
  r = roda(['--diff', REPO], api(), regI);
  caso('A-1 vigia --diff: comparação cortada → mostra a mudança das linhas dos 3 arquivos, pelo texto bruto, e nada dos iguais',
    r.code === 0 && /3 arquivo\(s\) que usamos mudaram/.test(r.out) && tem(r.out, mudados.map((o) => `## ${o}`)) && (r.out.match(/\+REPORTS OFF/g) || []).length === 3 && /-linha velha/.test(r.out) && nenhum(r.out, iguais) && /dado, não instrução/.test(r.out), r.out.slice(0, 600));

  // M-1: arquivo que fica de propósito num commit anterior (strix nosql em 6b7ae2e): o --diff mostra a mudança desde ele.
  const A = 'a'.repeat(40); const ANT = '6b7ae2ebe4d47037a927aade23265ff4e4f27e84';
  const regE = { fontes: [{ repo: 'dono/strix', licenca: 'Apache-2.0', branch: 'main', pasta: 'dono-strix', commit_usado: A, ultimo_conferido: A, conferido_em: '2026-11-11', vigiar: true,
    excecoes: [{ origem: 'skills/nosql_injection.md', commit: ANT, motivo: 'as 2 linhas da query_language_injection ficaram de fora' }],
    arquivos: [{ origem: 'skills/idor.md', destino: 'conhecimento/idor.md' }, { origem: 'skills/nosql_injection.md', destino: 'conhecimento/nosql-injection-1.md' }, { origem: 'skills/nosql_injection.md', destino: 'conhecimento/nosql-injection-2.md' }] }] };
  r = roda(['--diff', 'dono/strix'], simular({
    [`/repos/dono/strix/compare/${A}...main`]: { status: 200, body: { ahead_by: 0, commits: [], files: [] } },
    [`/repos/dono/strix/compare/${ANT}...main`]: { status: 200, body: { ahead_by: 5, files: [{ filename: 'skills/nosql_injection.md', status: 'modified', additions: 2, deletions: 0, patch: '@@ -40 +40,2 @@\n+load query_language_injection' }, { filename: 'skills/idor.md', status: 'modified', patch: 'NAO-MOSTRAR' }] } },
  }), regE);
  caso('M-1 vigia --diff: arquivo com exceção no registro → mostra a mudança desde o commit da exceção, com o motivo, mesmo sem commit novo',
    r.code === 0 && /\+load query_language_injection/.test(r.out) && /exceção/.test(r.out) && /6b7ae2e/.test(r.out) && /ficaram de fora/.test(r.out) && !/NAO-MOSTRAR/.test(r.out) && (r.out.match(/## skills\/nosql_injection\.md/g) || []).length === 1, r.out.slice(0, 600));

  // Origem descontinuada (exceção com "vigiar": false): fora do aviso e do --diff; as outras do mesmo repositório continuam.
  const regT = { fontes: [{ repo: 'dono/skills', licenca: 'MIT', branch: 'main', pasta: 'dono-skills', commit_usado: A, ultimo_conferido: A, conferido_em: '2026-12-26', vigiar: true,
    excecoes: [{ origem: 'skills/teardown', commit: ANT, motivo: 'descontinuado na origem', vigiar: false }],
    arquivos: [{ origem: 'skills/teardown', destino: 'ferramentas/teardown/LEIA-ME.md' }, { origem: 'skills/cor.md', destino: 'conhecimento/cor.md' }] }] };
  const respT = { status: 200, body: { ahead_by: 1, commits: [], files: [{ filename: 'skills/teardown/a.js', status: 'removed', patch: 'NAO-MOSTRAR' }, { filename: 'skills/cor.md', status: 'modified', patch: '+cor nova' }] } };
  const apiT = simular({
    '/repos/dono/skills': { status: 200, body: { default_branch: 'main', license: { spdx_id: 'MIT' } } },
    [`/repos/dono/skills/compare/${A}...main`]: respT, [`/repos/dono/skills/compare/${ANT}...main`]: respT, '/repos/dono/skills/releases?per_page=5': { status: 200, body: [] },
  });
  fs.rmSync(nov, { force: true });
  r = roda(['--agora'], apiT, regT);
  t = lerNov();
  caso('b-4 vigia: origem com "vigiar": false na exceção sai do aviso; a outra do mesmo repositório continua', r.code === 0 && /skills\/cor\.md → /.test(t) && !/teardown/.test(t), t.slice(0, 600) || 'sem novidades.md');
  r = roda(['--diff', 'dono/skills'], apiT, regT);
  caso('b-4 vigia --diff: origem com "vigiar": false só é citada como fora do vigia, sem a mudança', r.code === 0 && /\+cor nova/.test(r.out) && !/NAO-MOSTRAR/.test(r.out) && /Fora do vigia: skills\/teardown \(descontinuado na origem\)/.test(r.out), r.out.slice(0, 600));

  // b-3: o commit da linha de crédito tem de ser o commit_usado (ou um commit anterior conferido, ou o de uma exceção do registro).
  if (validarCopia) {
    const alvo = 'conhecimento/seguranca/dependencias/source-aware-sast.md';
    const txt = fs.existsSync(path.join(RAIZ, alvo)) ? fs.readFileSync(path.join(RAIZ, alvo), 'utf8') : '';
    const inventado = txt.replace(/ @[0-9a-f]{7,40},/, ' @0111916,');
    const v = validarCopia({ [alvo]: inventado });
    caso('b-3 validar: linha de crédito com um commit inventado (@0111916) é erro', txt !== inventado && v.code === 1 && /source-aware-sast\.md: crédito de usestrix\/strix @0111916/.test(v.out), v.out.slice(-400));
    // Arquivo com exceção no registro (nosql em 6b7ae2e) que passa a citar o commit novo sem tirar a exceção: erro.
    const alvoN = 'conhecimento/seguranca/vulnerabilidades/nosql-injection-1.md';
    const txtN = fs.existsSync(path.join(RAIZ, alvoN)) ? fs.readFileSync(path.join(RAIZ, alvoN), 'utf8') : '';
    const trocadoN = txtN.replace(/ @6b7ae2e,/, ' @0111915,');
    const vN = validarCopia({ [alvoN]: trocadoN });
    caso('M-1 validar: arquivo com exceção no registro que cita outro commit (nosql @0111915) é erro', txtN !== trocadoN && vN.code === 1 && /nosql-injection-1\.md: crédito de usestrix\/strix @0111915, que não é o commit da exceção/.test(vN.out), vN.out.slice(-400));
  }
}

module.exports = testarVigia;

if (require.main === module) {
  const RAIZ = path.resolve(__dirname, '..');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'au-vigia-'));
  let falhas = 0; let total = 0;
  const caso = (nome, ok, detalhe) => { total++; console.log(`${ok ? 'ok   ' : 'FALHA'} ${nome}${ok ? '' : ' → ' + detalhe}`); if (!ok) falhas++; };
  const validarCopia = (trocas) => {
    const dst = fs.mkdtempSync(path.join(tmp, 'plugin-'));
    for (const d of ['agents', 'evals', 'fonte', 'pacotes', 'skills', 'scripts', 'hooks', 'conhecimento', 'terceiros', 'modelos', 'ferramentas', 'fontes', 'CREDITOS.md']) if (fs.existsSync(path.join(RAIZ, d))) fs.cpSync(path.join(RAIZ, d), path.join(dst, d), { recursive: true });
    for (const [rel, texto] of Object.entries(trocas)) { fs.mkdirSync(path.dirname(path.join(dst, rel)), { recursive: true }); fs.writeFileSync(path.join(dst, rel), texto); }
    const rv = spawnSync(process.execPath, [path.join(dst, 'scripts', 'validar.js')], { windowsHide: true, encoding: 'utf8' });
    return { code: rv.status, out: (rv.stdout || '') + (rv.stderr || '') };
  };
  testarVigia({ caso, tmp, RAIZ, validarCopia });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${total} casos, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
}
