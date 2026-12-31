#!/usr/bin/env node
// Unified CLI entrypoint for Kiln UI (check, init, update, audit, spec, template, verify, inspect, mcp).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCli as runInitCli, runUpdateCli } from '../scripts/init-project.mjs';
import { runCli as runAuditCli } from '../scripts/audit-plugin.mjs';
import { runSpecCli } from '../scripts/spec-lookup.mjs';
import { runTemplateCli } from '../scripts/template-lookup.mjs';
import { startMcpServer } from '../scripts/mcp-server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function readManifest() {
  return JSON.parse(fs.readFileSync(path.join(rootDir, 'dist/manifest.json'), 'utf8'));
}

const HELP = `Kiln UI CLI — zero-dependency toolkit for Web Admin & WordPress AI workflows

Usage:
  kiln-ui check <target-dir> --host web|wp [--assets-dir <rel>] [--json]
  kiln-ui init <target-dir> --host web|wp [--prefix <slug>] [--assets-dir <rel>] [--starter] [--force] [--ts|--no-types] [--json]
  kiln-ui update <target-dir> --host web|wp [--assets-dir <rel>] [--dry-run] [--sync-helper] [--sync-private-styles] [--force] [--ts|--no-types] [--json]
  kiln-ui audit <dir-or-file...> --host web|wp [--assets <dir>] [--exclude <pat>] [--config <file>] [--expect <file>] [--allow-version-mismatch] [--strict] [--fix] [--dry-run] [--lang en|zh] [--json]
  kiln-ui spec <query> [--max-slices <n>] [--compact] [--max-chars <n>] [--json]
  kiln-ui spec --registry [--full] [--max-chars <n>] [--json]
  kiln-ui spec --wp-helper|--feedback [--max-chars <n>] [--json]
  kiln-ui spec --list [--json]
  kiln-ui template <query|--list> [--host web|wp] [--skeleton-only] [--section <name>] [--max-chars <n>] [--json]
  kiln-ui verify <dir-or-file...> [--host web|wp] [--exclude <pat>] [--config <file>] [--strict] [--lang en|zh] [--json]
  kiln-ui inspect <url...> [--host web|wp] [--strict] [--lang en|zh] [--screenshots <dir>] [--json]
  kiln-ui inspect --print-probe [--host web|wp] [--lang en|zh]
  kiln-ui mcp
  kiln-ui --version | -v
  kiln-ui --help | -h`;

const [cmd, ...rest] = process.argv.slice(2);

try {
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') {
    console.log(HELP);
  } else if (cmd === '-v' || cmd === '--version') {
    const manifest = readManifest();
    console.log(`kiln-ui v${manifest.version} (${manifest.buildId.slice(0, 12)})`);
  } else if (cmd === 'check') {
    const args = rest.includes('--check') ? rest : [...rest, '--check'];
    runInitCli(args);
  } else if (cmd === 'init') {
    runInitCli(rest);
  } else if (cmd === 'update') {
    runUpdateCli(rest);
  } else if (cmd === 'audit') {
    runAuditCli(rest);
  } else if (cmd === 'spec') {
    runSpecCli(rest);
  } else if (cmd === 'template') {
    runTemplateCli(rest);
  } else if (cmd === 'verify') {
    let runVerifyCli;
    try {
      ({ runVerifyCli } = await import('../scripts/verify-runtime.mjs'));
    } catch {
      throw new Error('Runtime verifier (scripts/verify-runtime.mjs) is not available in this checkout.');
    }
    runVerifyCli(rest);
  } else if (cmd === 'inspect') {
    let runInspectCli;
    try {
      ({ runInspectCli } = await import('../scripts/inspect-runtime.mjs'));
    } catch {
      throw new Error('Runtime inspector (scripts/inspect-runtime.mjs) is not available in this checkout.');
    }
    await runInspectCli(rest);
  } else if (cmd === 'mcp') {
    startMcpServer();
  } else {
    console.error(`Unknown command: ${cmd}\n\n${HELP}`);
    process.exitCode = 1;
  }
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  const exitCode = (cmd === 'audit' || cmd === 'verify' || cmd === 'inspect') ? 2 : 1;
  if (rest.includes('--json')) {
    if (cmd === 'audit') {
      console.log(JSON.stringify({ status: 'uncovered', gaps: [message] }));
    } else if (cmd === 'verify' || cmd === 'inspect') {
      console.log(JSON.stringify({ status: 'fail', passed: false, error: message }));
    } else {
      console.log(JSON.stringify({ status: 'error', error: message }));
    }
    process.exitCode = exitCode;
  } else {
    console.error(message);
    process.exitCode = exitCode;
  }
}
