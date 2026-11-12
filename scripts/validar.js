#!/usr/bin/env node
// Confere o plugin: cada agente gerado tem o protocolo comum idêntico, cabeçalho completo, seções na ordem e tamanho
// razoável; todo agente citado em pacotes.json existe; todo agente pertence a um pacote; cada skill tem cabeçalho.
// Sai 1 se houver erro. Use antes de cada commit.
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const erros = [];
const avisos = [];
const comum = fs.readFileSync(path.join(RAIZ, 'fonte', 'comum.md'), 'utf8').trim();
const SECOES = ['## Papel', '## Responsabilidades', '## Fora do escopo', '## Entrada e entrega', '## Referências de mercado',
  '## Método de trabalho', '## Critério de pronto', '## Erros conhecidos', '## Exemplo', '## Protocolo comum'];
const CAMPOS = ['name', 'description', 'tools', 'memory', 'effort', 'color'];

const dirAg = path.join(RAIZ, 'agents');
const agentes = fs.existsSync(dirAg) ? fs.readdirSync(dirAg).filter((f) => f.endsWith('.md')) : [];
if (!agentes.length) erros.push('agents/ vazio: rode node scripts/gerar-agentes.js');

for (const arq of agentes) {
  const t = fs.readFileSync(path.join(dirAg, arq), 'utf8');
  const nome = arq.replace(/\.md$/, '');
  const cab = (t.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  for (const c of CAMPOS) if (!new RegExp('^' + c + ':', 'm').test(cab)) erros.push(`${arq}: falta "${c}" no cabeçalho`);
  const n = (cab.match(/^name:\s*(.+)$/m) || [])[1];
  if (n && n.trim() !== nome) erros.push(`${arq}: name "${n.trim()}" difere do nome do arquivo`);
  const desc = (cab.match(/^description:\s*(.+)$/m) || [])[1] || '';
  if (!/Use para/.test(desc) || !/Não use para/.test(desc)) erros.push(`${arq}: description sem "Use para" e "Não use para"`);
  if (!t.includes(comum)) erros.push(`${arq}: protocolo comum diferente de fonte/comum.md (rode o gerador)`);
  // Progresso para a barra e o mapa (0.7.0): o passo está no protocolo e o agente consegue gravar o arquivo.
  if (!/\.claude\/base\/\.progresso\/<seu nome>-<código>\.json/.test(t)) erros.push(`${arq}: falta o passo de gravar o progresso (.claude/base/.progresso/)`);
  if (!/^tools:.*\bWrite\b/m.test(cab)) erros.push(`${arq}: sem a ferramenta Write (precisa gravar o progresso e a memória)`);
  let pos = -1;
  for (const s of SECOES) {
    const p = t.indexOf(s);
    if (p < 0) erros.push(`${arq}: falta a seção "${s}"`);
    else if (p < pos) erros.push(`${arq}: seção "${s}" fora de ordem`);
    else pos = p;
  }
  // Padrão de excelência: 3 a 5 referências das melhores da função, cada uma com link aberto (nada "a confirmar").
  const refs = (t.split('## Referências de mercado')[1] || '').split('## Método de trabalho')[0];
  const itens = refs.split(/\n(?=- \*\*)/).filter((x) => /^\s*-?\s*\*\*/.test(x.trim()) || x.trim().startsWith('- **'));
  const comLink = itens.filter((x) => /Fonte:\s*https:\/\/\S+/.test(x) && /\*\*Aqui:\*\*/.test(x));
  if (comLink.length < 3 || itens.length > 5) erros.push(`${arq}: referências de mercado ${comLink.length} com "Aqui:" e "Fonte: https://" (exigido 3 a 5)`);
  if (/a confirmar/i.test(refs)) erros.push(`${arq}: referência marcada "(a confirmar)": abra a fonte ou troque a referência`);
  // Empresas DIFERENTES (pela 1ª palavra do nome: "Google (x)" e "Google People Ops" contam como uma só).
  const empresas = new Set(comLink.filter((x) => /\[empresa\]/.test(x))
    .map((x) => ((x.match(/\*\*([^*]+)\*\*/) || [])[1] || '').replace(/\(.*$/, '').trim().split(/\s+/)[0].toLowerCase())).size;
  if (empresas < 3) erros.push(`${arq}: ${empresas} empresa(s) diferente(s) marcada(s) [empresa] (exigido pelo menos 3 das melhores empresas da função)`);
  if (itens.some((x) => !/\[(empresa|norma|autor)\]/.test(x))) erros.push(`${arq}: referência sem marca [empresa], [norma] ou [autor]`);
  // Evals: 3 a 20 casos, com pelo menos 1 regressão e 1 gatilho negativo.
  const evArq = path.join(RAIZ, 'evals', nome + '.md');
  if (!fs.existsSync(evArq)) erros.push(`${arq}: sem evals/${nome}.md`);
  else {
    const ev = fs.readFileSync(evArq, 'utf8');
    const casos = (ev.match(/^### Caso/gm) || []).length;
    if (casos < 3 || casos > 20) erros.push(`evals/${nome}.md: ${casos} casos (exigido 3 a 20)`);
    if (!/Tipo:\s*regress/i.test(ev)) erros.push(`evals/${nome}.md: falta caso de regressão`);
    if (!/Tipo:\s*gatilho negativo/i.test(ev)) erros.push(`evals/${nome}.md: falta caso de gatilho negativo`);
    for (const campo of ['Pedido:', 'Deve:', 'Não deve:']) if ((ev.match(new RegExp(campo, 'g')) || []).length < casos) erros.push(`evals/${nome}.md: algum caso sem "${campo}"`);
  }
  const especifico = t.length - comum.length;
  const linhas = t.slice(0, t.indexOf('## Protocolo comum')).split('\n').length;
  if (linhas > 90) avisos.push(`${arq}: parte específica com ${linhas} linhas (meta ≤ 90)`);
  if (especifico < 0) erros.push(`${arq}: arquivo menor que o protocolo comum`);
}

// Placar (0.7.0): o revisor termina o relatório com a linha fixa que o gancho lê, e o eval cobra a linha.
const LINHA_FIXA = 'Placar: autor=<agente> cod=<código> veredito=sim|não B=<n> A=<n> M=<n> b=<n> ids=<A-1,M-2,…>';
try { if (!fs.readFileSync(path.join(dirAg, 'revisor.md'), 'utf8').includes(LINHA_FIXA)) erros.push(`revisor.md: falta a linha fixa do placar ("${LINHA_FIXA}")`); } catch (e) { erros.push('revisor.md não existe'); }
try { if (!/Placar:/.test(fs.readFileSync(path.join(RAIZ, 'evals', 'revisor.md'), 'utf8'))) erros.push('evals/revisor.md: falta o caso da linha Placar'); } catch (e) { /* já acusado acima */ }

const pac = JSON.parse(fs.readFileSync(path.join(RAIZ, 'pacotes', 'pacotes.json'), 'utf8'));
const citados = new Set();
for (const [id, p] of Object.entries(pac.pacotes)) {
  for (const a of p.agentes) {
    citados.add(a);
    if (!agentes.includes(a + '.md')) erros.push(`pacotes.json: pacote "${id}" cita agente inexistente "${a}"`);
  }
  if (!p.sempre && !(p.palavras || []).length && !(p.arquivos || []).length) erros.push(`pacotes.json: pacote "${id}" sem palavras nem arquivos`);
}
for (const a of agentes) if (!citados.has(a.replace(/\.md$/, ''))) erros.push(`${a}: não pertence a nenhum pacote`);

const dirSk = path.join(RAIZ, 'skills');
for (const s of fs.readdirSync(dirSk)) {
  const f = path.join(dirSk, s, 'SKILL.md');
  if (!fs.existsSync(f)) { erros.push(`skills/${s}: sem SKILL.md`); continue; }
  const cab = (fs.readFileSync(f, 'utf8').match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  if (!/^name:\s*/m.test(cab) || !/^description:\s*/m.test(cab)) erros.push(`skills/${s}/SKILL.md: cabeçalho sem name/description`);
}

// Checklist de lançamento (0.8.0): todo item tem "Verificar:" (comportamento provado, não existência) e, se cita lei
// brasileira, traz o link oficial (gov.br) no próprio item.
const dirCL = path.join(dirSk, 'checklist-lancamento');
if (fs.existsSync(dirCL)) {
  const arqItens = path.join(dirCL, 'itens.md');
  if (!fs.existsSync(arqItens)) erros.push('skills/checklist-lancamento: sem itens.md');
  else {
    const itensCL = [];
    for (const l of fs.readFileSync(arqItens, 'utf8').split(/\r?\n/)) {
      if (/^- \*\*[A-Z][\w-]*-\d+ ·/.test(l)) itensCL.push(l);
      else if (itensCL.length && itensCL[itensCL.length - 1] && /^\s+\S/.test(l)) itensCL[itensCL.length - 1] += '\n' + l;
      else if (!/^\s*$/.test(l)) itensCL.push(null);
    }
    for (const it of itensCL.filter(Boolean)) {
      const id = it.match(/^- \*\*([A-Z][\w-]*-\d+)/)[1];
      if (!/Verificar:/.test(it)) erros.push(`skills/checklist-lancamento/itens.md: ${id} sem "Verificar:"`);
      if (/\b(Lei|Decreto|Resolução|LGPD|CDC|Marco Civil|LBI|ECA Digital)\b/.test(it) && !/https:\/\/[^\s)]*\.gov\.br/.test(it)) {
        erros.push(`skills/checklist-lancamento/itens.md: ${id} cita lei sem o link oficial (gov.br)`);
      }
    }
  }
}

// Referências sob demanda (0.8.0, docs/pesquisas/inventario-plugins-2026-11.md): os agentes leem arquivos da pasta do plugin pelo
// caminho `${CLAUDE_PLUGIN_ROOT}/...` (o Claude Code troca a variável no corpo do agente; provado num `claude -p` real).
// Regras: todo caminho citado existe; no máximo 8 linhas "- Quando …" por agente; arquivo de referência ≤ 15 KB e com a
// linha de crédito (adaptado, com a licença em terceiros/, ou texto próprio).
const LIMITE_REF = 15 * 1024;
const MAX_GATILHOS = 8;
const pastasTerceiros = new Set(fs.existsSync(path.join(RAIZ, 'terceiros')) ? fs.readdirSync(path.join(RAIZ, 'terceiros')) : []);
const listar = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? listar(path.join(dir, e.name)) : [path.join(dir, e.name)]);
};
const rel = (f) => path.relative(RAIZ, f).split(path.sep).join('/');
const arquivosRef = [...listar(path.join(RAIZ, 'conhecimento')),
  ...fs.readdirSync(path.join(RAIZ, 'fonte', 'agentes')).flatMap((p) => listar(path.join(RAIZ, 'fonte', 'agentes', p, 'referencias')))]
  .filter((f) => f.endsWith('.md'));
for (const f of arquivosRef) {
  const tam = fs.statSync(f).size;
  if (tam > LIMITE_REF) erros.push(`${rel(f)}: ${(tam / 1024).toFixed(1)} KB (limite 15 KB por arquivo de referência: divida e ponha um INDICE.md)`);
  const l1 = fs.readFileSync(f, 'utf8').split(/\r?\n/)[0];
  if (/^<!-- Adaptado de /.test(l1)) {
    const pasta = (l1.match(/Licença em terceiros\/([^/\s]+)\//) || [])[1];
    if (!pasta || !pastasTerceiros.has(pasta) || !fs.existsSync(path.join(RAIZ, 'terceiros', pasta, 'LICENSE'))) erros.push(`${rel(f)}: crédito sem "Licença em terceiros/<pasta>/" com o LICENSE dentro`);
    if (!/@[0-9a-f]{7,40}\b/.test(l1)) erros.push(`${rel(f)}: crédito sem o commit de origem (@<commit>)`);
    if (!/©/.test(l1)) erros.push(`${rel(f)}: crédito sem o aviso de copyright (©)`);
    if (!/Alterações:[^>]*alterado por agentes-ultimate/.test(l1)) erros.push(`${rel(f)}: crédito sem "Alterações: …; alterado por agentes-ultimate" (Apache §4b)`);
  } else if (!/^<!-- Texto próprio do agentes-ultimate/.test(l1)) {
    erros.push(`${rel(f)}: 1ª linha sem o crédito ("<!-- Adaptado de …" ou "<!-- Texto próprio do agentes-ultimate …")`);
  }
}
const citaveis = [...agentes.map((a) => path.join(dirAg, a)), ...listar(dirSk).filter((f) => f.endsWith('.md')), ...arquivosRef];
const citadosRef = new Set();
for (const f of citaveis) {
  const t = fs.readFileSync(f, 'utf8');
  // Nos arquivos de referência a variável não é trocada: lá a raiz do plugin se escreve "<plugin>/".
  for (const m of t.matchAll(/(\$\{CLAUDE_PLUGIN_ROOT\}|<plugin>)\/([^\s`'")<>*]+)/g)) {
    const alvo = m[2].replace(/[.,;:]+$/, '');
    citadosRef.add(alvo.replace(/\/$/, ''));
    if (!fs.existsSync(path.join(RAIZ, alvo))) erros.push(`${rel(f)}: cita ${m[1]}/${alvo}, que não existe`);
  }
}
for (const arq of agentes) {
  const t = fs.readFileSync(path.join(dirAg, arq), 'utf8');
  const sec = (t.split('\n## Referências sob demanda')[1] || '').split('\n## ')[0];
  const gat = sec.split('\n').filter((l) => /^- /.test(l)).length; // toda linha de item conta, comece ou não com "Quando"
  if (gat > MAX_GATILHOS) erros.push(`${arq}: ${gat} linhas de gatilho em "Referências sob demanda" (máximo ${MAX_GATILHOS})`);
  if (sec && !gat) erros.push(`${arq}: seção "Referências sob demanda" sem nenhuma linha "- Quando …, leia …"`);
}
// Índice (conhecimento/indice.json): cabeçalho "ref:" em cada referência, agentes que existem, 2 pedidos que puxam e 1
// que não puxa (rodados contra o roteador no testar-hooks.js), e o arquivo gerado em dia com as referências.
if (fs.existsSync(path.join(RAIZ, 'conhecimento'))) {
  const ind = require(path.join(RAIZ, 'scripts', 'indice-referencias.js'));
  const { referencias, problemas } = ind.montar(RAIZ);
  for (const p of problemas) erros.push(p);
  for (const r of referencias) {
    for (const a of r.agentes) if (!agentes.includes(a + '.md')) erros.push(`${r.arquivo}: "ref:" cita o agente "${a}", que não existe`);
    if (!r.teste || r.teste.sim.length < 2 || r.teste.nao.length < 1) erros.push(`${r.arquivo}: 3ª linha sem "<!-- teste-ref: sim=<pedido> | <pedido>; nao=<pedido> -->" (2 que puxam, 1 que não)`);
  }
  let atual = '';
  try { atual = fs.readFileSync(path.join(RAIZ, 'conhecimento', 'indice.json'), 'utf8'); } catch (e) { /* falta */ }
  if (atual.replace(/\r\n/g, '\n') !== ind.texto(referencias)) erros.push('conhecimento/indice.json desatualizado ou ausente: rode node scripts/gerar-agentes.js');
}
// T35: frases-chave do protocolo comum em cada agente (a igualdade inteira já é conferida; estas dizem o que não pode sumir do comum).
for (const canario of ['Prova pela fonte real', 'Nunca invente dados', 'Desculpas comuns', 'Sinais de alerta', 'Verifique antes de afirmar']) {
  if (!comum.includes(canario)) erros.push(`fonte/comum.md: sumiu a frase-chave "${canario}"`);
}
// Janela piscando no Windows: toda chamada de processo em hooks/ e scripts/ leva windowsHide.
{
  const { semWindowsHide } = require(path.join(RAIZ, 'scripts', 'chamadas-processo.js'));
  for (const d of ['hooks', 'scripts', 'ferramentas', 'modelos']) {
    for (const f of listar(path.join(RAIZ, d)).filter((x) => /\.(js|mjs|cjs)$/.test(x))) {
      for (const a of semWindowsHide(fs.readFileSync(f, 'utf8'))) erros.push(`${rel(f)}:${a.linha}: ${a.nome}(...) sem windowsHide (abre janela no Windows)`);
      for (const a of require(path.join(RAIZ, 'scripts', 'chamadas-processo.js')).shellDestacado(fs.readFileSync(f, 'utf8'))) erros.push(`${rel(f)}:${a.linha}: ${a.nome}(...) com shell e detached (o Windows abre janela visível para o programa chamado; use node destacado sem shell)`);
    }
  }
}
// Campos de skill e de agente: as skills só do usuário ficam marcadas; maxTurns é número; allowed-tools não é vazio.
for (const s of ['placar', 'registrar-defeito', 'ver-mapa', 'atualizar-fontes']) {
  const f = path.join(dirSk, s, 'SKILL.md');
  if (fs.existsSync(f) && !/^disable-model-invocation:\s*true/m.test(fs.readFileSync(f, 'utf8'))) erros.push(`skills/${s}/SKILL.md: skill só do usuário sem "disable-model-invocation: true"`);
}
for (const f of [...agentes.map((a) => path.join(dirAg, a)), ...listar(dirSk).filter((x) => x.endsWith('SKILL.md'))]) {
  const cab = (fs.readFileSync(f, 'utf8').match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const mt = cab.match(/^maxTurns:\s*(.*)$/m);
  if (mt && !/^\d+$/.test(mt[1].trim())) erros.push(`${rel(f)}: maxTurns "${mt[1].trim()}" não é número`);
  const at = cab.match(/^allowed-tools:\s*(.*)$/m);
  if (at && !at[1].trim()) erros.push(`${rel(f)}: allowed-tools vazio`);
}
// Versões coerentes: plugin.json = marketplace.json (o topo do CHANGELOG pode estar "em construção" da versão seguinte).
try {
  const vp = JSON.parse(fs.readFileSync(path.join(RAIZ, '.claude-plugin', 'plugin.json'), 'utf8')).version;
  const mk = JSON.parse(fs.readFileSync(path.join(RAIZ, '.claude-plugin', 'marketplace.json'), 'utf8'));
  const vm = ((mk.plugins || [])[0] || {}).version;
  if (vm && vm !== vp) erros.push(`versões diferentes: plugin.json ${vp}, marketplace.json ${vm}`);
  const topo = (fs.readFileSync(path.join(RAIZ, 'CHANGELOG.md'), 'utf8').match(/^## (\d+\.\d+\.\d+)/m) || [])[1];
  if (topo && topo.localeCompare(vp, undefined, { numeric: true }) < 0) erros.push(`CHANGELOG: topo ${topo} é anterior à versão ${vp} do plugin.json`);
} catch (e) { /* cópia parcial de teste, sem .claude-plugin */ }
// Links das "Fonte: https://" dos agentes: só com --links (usa a rede; site que bloqueia robô dá falso negativo).
if (process.argv.includes('--links')) {
  const links = new Set();
  for (const a of agentes) for (const m of fs.readFileSync(path.join(dirAg, a), 'utf8').matchAll(/Fonte:\s*(https:\/\/\S+)/g)) links.add(m[1]);
  const sim = process.env.AGENTES_ULTIMATE_LINKS_SIMULAR ? JSON.parse(fs.readFileSync(process.env.AGENTES_ULTIMATE_LINKS_SIMULAR, 'utf8')) : null;
  const res = spawnLinks([...links], sim);
  for (const [u, st] of res) if (!(st >= 200 && st < 400) && st !== 403) erros.push(`link quebrado (${st}): ${u}`);
  console.log(`links: ${res.length} conferidos`);
}
function spawnLinks(lista, sim) {
  if (sim) return lista.map((u) => [u, sim[u] || sim['*'] || 200]);
  const prog = 'const u=process.argv.slice(1);(async()=>{const r=[];for(const x of u){try{const f=await fetch(x,{method:"HEAD",redirect:"follow",signal:AbortSignal.timeout(10000)});r.push([x,f.status])}catch(e){r.push([x,0])}}console.log(JSON.stringify(r))})()';
  const s = require('child_process').spawnSync(process.execPath, ['-e', prog, ...lista], { windowsHide: true, encoding: 'utf8', timeout: 300000 });
  try { return JSON.parse(s.stdout); } catch (e) { return []; }
}
// Registro das fontes (fontes/fontes.json): toda fonte citada em terceiros/, no CREDITOS.md ou numa linha de crédito
// está no registro; a lista origem → destino do registro está em dia com as linhas de crédito.
{
  const fr = require(path.join(RAIZ, 'scripts', 'fontes-registro.js'));
  const reg = fr.ler(RAIZ);
  const usosF = fr.usos(RAIZ);
  const temTerceiros = pastasTerceiros.size > 0;
  if (!reg) { if (temTerceiros || Object.keys(usosF).length) erros.push('fontes/fontes.json ausente ou inválido: toda fonte de terceiros entra no registro'); } else {
    const porRepo = new Map(reg.fontes.map((f) => [f.repo, f]));
    for (const f of reg.fontes) {
      if (!/^[\w.-]+\/[\w.-]+$/.test(f.repo || '')) erros.push(`fontes/fontes.json: fonte sem "repo" dono/nome`);
      for (const c of ['commit_usado', 'ultimo_conferido']) if (!/^[0-9a-f]{40}$/.test(f[c] || '')) erros.push(`fontes/fontes.json: ${f.repo} sem "${c}" (40 hex)`);
      if (!('licenca' in f) || !f.branch) erros.push(`fontes/fontes.json: ${f.repo} sem "licenca" ou "branch"`);
      for (const c of f.commits_anteriores || []) if (!/^[0-9a-f]{40}$/.test(c)) erros.push(`fontes/fontes.json: ${f.repo} com commit em "commits_anteriores" fora de 40 hex`);
      for (const e of f.excecoes || []) if (!e.origem || !/^[0-9a-f]{40}$/.test(e.commit || '') || !e.motivo) erros.push(`fontes/fontes.json: ${f.repo} com exceção sem "origem", "commit" (40 hex) ou "motivo"`);
    }
    for (const repo of Object.keys(usosF)) if (!porRepo.has(repo)) erros.push(`linha de crédito cita ${repo}, que não está em fontes/fontes.json (fonte nova entra no registro antes)`);
    // O commit da linha de crédito é o commit_usado, um commit anterior com o texto conferido ("commits_anteriores") ou o da
    // exceção daquele arquivo ("excecoes"): commit inventado ou trocado é erro, sem rede (revisão de 11/11, b-3).
    for (const [repo, lista] of Object.entries(usosF)) {
      const f = porRepo.get(repo);
      if (!f) continue;
      const exc = (o) => (f.excecoes || []).filter((e) => e.origem === o).map((e) => e.commit || '');
      for (const u of lista) {
        const aceitos = exc(u.origem).length ? exc(u.origem) : [f.commit_usado || '', ...(f.commits_anteriores || [])];
        if (!aceitos.some((c) => c.startsWith(u.commit))) erros.push(`${u.destino}: crédito de ${repo} @${u.commit}, que não é ${exc(u.origem).length ? 'o commit da exceção do registro para ' + u.origem : 'o commit_usado do registro nem um de "commits_anteriores"'}`);
      }
    }
    for (const p of pastasTerceiros) if (!reg.fontes.some((f) => f.pasta === p)) erros.push(`terceiros/${p}/ não corresponde a nenhuma fonte de fontes/fontes.json`);
    let cred = '';
    try { cred = fs.readFileSync(path.join(RAIZ, 'CREDITOS.md'), 'utf8'); } catch (e) { /* sem CREDITOS */ }
    for (const m of cred.matchAll(/^\| ([\w.-]+\/[\w.-]+) \| ([0-9a-f]{40}) \|/gm)) {
      const f = porRepo.get(m[1]);
      if (!f) erros.push(`CREDITOS.md cita ${m[1]}, que não está em fontes/fontes.json`);
      else if (f.commit_usado !== m[2]) erros.push(`CREDITOS.md: commit de ${m[1]} difere do commit_usado do registro`);
    }
    const sinc = fr.sincronizado(RAIZ);
    if (fr.texto(sinc) !== fs.readFileSync(fr.ARQ(RAIZ), 'utf8').replace(/\r\n/g, '\n')) erros.push('fontes/fontes.json: lista "arquivos" fora de dia com as linhas de crédito (rode node scripts/gerar-agentes.js)');
  }
}
for (const f of arquivosRef) {
  const r = rel(f);
  if (/(^|\/)INDICE\.md$|^conhecimento\/LEIA-ME\.md$/.test(r)) continue;
  const viaCitacao = [...citadosRef].some((c) => r === c || r.startsWith(c + '/'));
  const viaIndice = arquivosRef.some((g) => /INDICE\.md$/.test(g) && fs.readFileSync(g, 'utf8').includes(path.basename(f)));
  if (!viaCitacao && !viaIndice) avisos.push(`${r}: nenhum agente, skill ou INDICE.md cita este arquivo`);
}

// Norma brasileira citada nos agentes (0.8.0, D-e): "Lei", "Decreto", "Resolução", "LC" ou "MP" com número pede o link
// oficial (gov.br) na mesma linha ou nas 2 seguintes (a citação costuma quebrar a linha). Citar de novo, no mesmo arquivo,
// uma norma já linkada não pede outro link.
const NORMA = /\b(?:Lei(?: Complementar)?|Decreto(?:-Lei)?|Resolução(?: CD\/ANPD)?|LC|MP)\s+(?:n[º°o.]\s*)?(\d[\d.]*(?:\/\d{2,4})?)/g;
const LINK_OFICIAL = /https:\/\/[^\s)]*\.gov\.br/;
function arquivosMd(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivosMd(path.join(dir, e.name)) : e.name.endsWith('.md') ? [path.join(dir, e.name)] : []));
}
for (const arq of arquivosMd(path.join(RAIZ, 'fonte'))) {
  const texto = fs.readFileSync(arq, 'utf8');
  const corpo = texto.replace(/^---\n[\s\S]*?\n---\n/, (m) => m.replace(/[^\n]/g, ' '));
  const linhas = corpo.split(/\r?\n/);
  const perto = (i) => linhas.slice(i, i + 3).join(' ');
  const linkada = (num) => linhas.some((l, i) => l.includes(num) && LINK_OFICIAL.test(perto(i)));
  linhas.forEach((l, i) => {
    for (const m of l.matchAll(NORMA)) {
      const base = m[1].split('/')[0].replace(/\.$/, '');
      if (LINK_OFICIAL.test(perto(i)) || linkada(base)) continue;
      avisos.push(`${path.relative(RAIZ, arq).split(path.sep).join('/')}:${i + 1}: "${m[0]}" sem link oficial (gov.br) na linha ou nas 2 seguintes`);
    }
  });
}

for (const a of avisos) console.log('AVISO ' + a);
for (const e of erros) console.log('ERRO  ' + e);
console.log(`${agentes.length} agentes, ${Object.keys(pac.pacotes).length} pacotes, ${fs.readdirSync(dirSk).length} skills · ${erros.length} erro(s), ${avisos.length} aviso(s)`);
process.exit(erros.length ? 1 : 0);
