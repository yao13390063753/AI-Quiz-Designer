#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { RecordedCodexProvider } from './engine/providers.js';
import { runWorkflow, prepareWorkflow, respondWorkflow, inspectWorkflow } from './engine/workflow.js';

const usage = `AI Quiz Designer V0.1 — offline workflow, zero external API calls
node cli.mjs run --flow baseline|pipeline --source examples/midnight --brief examples/midnight/brief.json --out runs/unique-name
node cli.mjs prepare --flow baseline|pipeline --brief path/brief.json --out runs/new-name
node cli.mjs respond --out runs/new-name --response path/stage-response.json
node cli.mjs status --out runs/new-name
run replays recorded artifacts; prepare/respond imports newly authored Codex outputs one stage at a time.
Existing run directories are never silently overwritten. V0.1 scoring supports novelty/structure only.`;
try {
  const [command, ...args] = process.argv.slice(2);
  if (!command || ['help', '--help', '-h'].includes(command)) { console.log(usage); process.exitCode = 0; }
  else {
    if (!['run', 'prepare', 'respond', 'status'].includes(command)) throw new Error(`Unknown command: ${command}`);
    const options = {};
    for (let i = 0; i < args.length; i += 2) {
      const key = args[i]; const value = args[i + 1];
      if (!/^--[a-z]+$/.test(key) || !value || value.startsWith('--') || Object.hasOwn(options, key.slice(2))) throw new Error(`Invalid or duplicate option: ${key}`);
      options[key.slice(2)] = value;
    }
    const allowed = { run: ['flow', 'source', 'brief', 'out'], prepare: ['flow', 'brief', 'out'], respond: ['out', 'response'], status: ['out'] }[command];
    for (const key of Object.keys(options)) if (!allowed.includes(key)) throw new Error(`Unknown option: --${key}`);
    for (const key of allowed) if (!options[key]) throw new Error(`Missing --${key}`);
    let result;
    if (command === 'respond') result = await respondWorkflow({ outDir: options.out, responsePath: options.response });
    else if (command === 'status') result = await inspectWorkflow({ outDir: options.out });
    else {
      const brief = JSON.parse((await readFile(options.brief, 'utf8')).replace(/^\uFEFF/, ''));
      const input = { flow: options.flow, brief, outDir: options.out };
      result = command === 'prepare' ? await prepareWorkflow(input) : await runWorkflow({ ...input, provider: new RecordedCodexProvider({ sourceDir: options.source, flow: options.flow }) });
    }
    console.log(JSON.stringify({ outDir: result.outDir, status: result.manifest?.status ?? result.status ?? 'awaiting-response', pending: result.pending ?? null, requestPath: result.requestPath ?? null, externalApiCalls: 0, executionMode: result.manifest?.executionMode ?? (command === 'status' ? undefined : 'manual-codex-import') }, null, 2));
  }
} catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }
