#!/usr/bin/env node
// Travas (PreToolUse em Bash/PowerShell). Regras que viram código em vez de lembrete:
//   - heredoc gravando script com barra invertida → bloqueia (estraga o arquivo no Windows/Git Bash);
//   - commit em forma que dá para ler com certeza → lê o que ele leva: segredo de alta certeza ou arquivo sensível bloqueia,
//     média certeza pergunta. A forma simples com conteúdo limpo nunca pergunta;
//   - a palavra commit em qualquer outra forma → lê o que já está preparado e pergunta, sem adivinhar;
//   - push → lê os commits que ainda não foram para o remoto (última barreira) e sempre pede confirmação;
//   - leitura em processo filho, com prazo: estourou, pergunta; nunca libera calado.
//   - com .claude/base/travas-sem-perguntar na pasta do projeto (opção, desligada por padrão), o que perguntaria passa: o que
//     não foi conferido vira aviso, e os bloqueios continuam sempre. Push com arquivo de nome sensível, que perguntaria, bloqueia.
// Depois do comando, hooks/trava-depois.js lê o commit novo. Esta trava nunca executa texto do comando.
// Saída 2 + stderr = bloqueio com o motivo. A mensagem diz arquivo:linha e o tipo, nunca o valor.
'use strict';
const fs = require('fs');
const path = require('path');
const { lerComando, pastasCitadas, naSessao } = require('./trava-comando');
const { lerComPrazo } = require('./leitor-segredos');

const NAO_CONFERIDO = 'este comando publica e também pode criar ou mudar commits antes disso: o segredo não pôde ser conferido antes de publicar. Separe: faça o commit num comando e o push em outro, para a trava ler o que vai sair.';
// Publicação sem a palavra git push: gh com --push ou repo create, e os scripts de publicar.
const OUTRO_PUBLICA = /\bgh\b[^\n;&|]*\s--push\b|\bgh\s+repo\s+create\b|\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:deploy|publish|release)\b/i;
const PUBLICAR = 'publicar é visível a outros. Confirme que quer enviar agora. Se for um lançamento ou abrir para mais gente, rodou o /checklist-lancamento?';
const curta = (l) => l.join('\n  ');
const bloquear = (msg) => { process.stderr.write(msg + '\n'); process.exit(2); };
// Pasta do projeto: a que o Claude Code informa ao gancho; sem ela, a da sessão. Uma pasta visitada com cd não liga a opção.
let sessao = process.cwd();
const semPerguntar = () => fs.existsSync(path.join(process.env.CLAUDE_PROJECT_DIR || sessao, '.claude', 'base', 'travas-sem-perguntar'));
const sair = (pede) => {
  if (pede.length && semPerguntar()) {
    const avisos = pede.filter((m) => m !== PUBLICAR);
    if (avisos.length) process.stdout.write(JSON.stringify({ systemMessage: 'agentes-ultimate (travas-sem-perguntar): passou sem pergunta. ' + avisos.join('\n') }));
    process.exit(0);
  }
  if (pede.length) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: 'agentes-ultimate: ' + pede.join('\n') } }));
  process.exit(0);
};

function decidir(d) {
  const cmd = String((d.tool_input || {}).command || '');
  const cwd = d.cwd || process.cwd();
  sessao = cwd;
  if (/<<-?\s*['"]?\w+['"]?/.test(cmd) && />>?\s*["']?[^\s"'|;&]+\.(js|cjs|mjs|ps1|py|sh)\b/.test(cmd) && cmd.includes('\\')) {
    bloquear('agentes-ultimate: script com barra invertida não se grava por heredoc (o arquivo sai estragado). Use a ferramenta de escrita de arquivo e rode com o interpretador.');
  }
  const pede = [];
  if (/\bnpm\s+publish\b/.test(cmd) || /\b(vercel|netlify)\b.*--prod\b/.test(cmd)) pede.push(PUBLICAR);
  // Aspas e barras no meio da palavra não escondem: com''mit também é commit.
  const plano = cmd.replace(/['"\\`^]/g, '');
  const temCommit = /\bcommit\b/i.test(plano);
  const outroPublica = OUTRO_PUBLICA.test(plano);
  const temPush = (/\bpush\b/i.test(plano) && /\bgit\b/i.test(plano)) || outroPublica;
  if (!temCommit && !temPush) sair(pede);
  let c = lerComando(cmd, cwd, d.tool_name);
  if (outroPublica && c.tipo !== 'incerto') c = { tipo: 'incerto', motivo: 'publicação fora do git push' };
  if (c.tipo === 'inofensivo') sair(pede);
  const pedidos = [];
  const fora = new Set(); // pastas fora da sessão: nenhum git roda lá antes da permissão
  let publica = false;
  if (c.tipo === 'simples') {
    pedidos.push(...c.commits);
    for (const p of c.pushes) { publica = true; if (naSessao(p, cwd)) pedidos.push({ tipo: 'naoEnviados', cwd: p }); else fora.add(p); }
  } else {
    pedidos.push({ tipo: 'preparado', cwd });
    if (temPush) {
      publica = true;
      for (const p of [...new Set([...pastasCitadas(cmd, cwd), ...(c.pushes || [])])]) { if (naSessao(p, cwd)) pedidos.push({ tipo: 'naoEnviados', cwd: p }); else fora.add(p); }
      for (const p of pastasCitadas(cmd, cwd, true)) fora.add(p);
    }
    if (temPush) pede.push(NAO_CONFERIDO);
    if (temCommit) pede.push(`este comando pode criar um commit de um jeito que não dá para ler com certeza (${c.motivo}). Confirme só se souber o que ele leva: segredo ou arquivo sensível não pode ir.`);
  }
  if (fora.size) pede.push(`não conferido: pasta fora da sessão (${[...fora].join(', ')}). Nenhum git rodou lá; o que vai ser publicado não foi lido.`);
  if (publica) pede.push(PUBLICAR);
  if (!pedidos.length) sair(pede);
  lerComPrazo(pedidos, 7000, (r, motivo) => {
    if (!r) { pede.push(`não deu para conferir o que vai no git (${motivo}). Confira que não vai segredo, ou faça commits menores.`); sair(pede); }
    if (r.altos.length) {
      bloquear(`agentes-ultimate: o git levaria um segredo (o valor não é mostrado):\n  ${curta(r.altos)}\n` +
        'Tire o valor do arquivo (leia de uma variável de ambiente e cite pelo nome), prepare de novo com git add. Se já está em um commit, desfaça o commit antes de publicar. ' +
        'Se ele já saiu desta máquina, troque-o: crie o novo, ponha no ar, revogue o antigo e prove que o antigo falha. É exemplo? Troque o valor por um marcador como <senha> ou ${VARIAVEL}.');
    }
    const soPush = pedidos.every((p) => p.tipo === 'naoEnviados');
    if (r.ruins.length && !soPush) {
      bloquear(`agentes-ultimate: o commit levaria arquivo sensível para o git:\n  ${curta(r.ruins)}\nTire do commit (\`git restore --staged <arquivo>\`, se já preparado) e ponha o padrão no .gitignore.`);
    }
    if (r.ruins.length && semPerguntar()) {
      bloquear(`agentes-ultimate: os commits que vão sair têm arquivo sensível:\n  ${curta(r.ruins)}\n` +
        'Apagar num commit novo não basta: ele continua no histórico. Desfaça os commits que ainda não saíram (`git reset --soft <último commit já enviado>`), tire o arquivo (`git restore --staged <arquivo>`), ponha o padrão no .gitignore e faça o commit de novo. ' +
        'É para enviar mesmo assim? Quem decide é o usuário: sem o arquivo .claude/base/travas-sem-perguntar, a trava volta a perguntar.');
    }
    if (r.ruins.length) pede.push(`os commits que vão sair têm arquivo de nome sensível:\n  ${curta(r.ruins)}`);
    if (r.medios.length) pede.push(`parece haver um segredo (média certeza; o valor não é mostrado):\n  ${curta(r.medios)}\nConfirme só se for valor de exemplo ou de teste.`);
    if (r.incompleta) pede.push('parte do conteúdo não foi lida: grande demais para conferir no tempo do gancho, ou arquivo que não abriu. Confira que não vai segredo (ou faça commits menores).');
    sair(pede);
  });
}

let entrada = '';
process.stdin.on('data', (c) => { entrada += c; });
process.stdin.on('end', () => {
  let d;
  try { d = JSON.parse(entrada || '{}'); } catch (e) { process.exit(0); }
  try { decidir(d); } catch (e) {
    // Erro interno em comando de git não libera calado; nos outros a trava não atrapalha.
    if (/\b(commit|push)\b/i.test(String((d.tool_input || {}).command || ''))) sair(['não deu para conferir este comando (erro interno da trava). Confira que não vai segredo.']);
    process.exit(0);
  }
});
