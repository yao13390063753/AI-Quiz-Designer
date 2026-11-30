import { readFile, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';

// This provider loads recorded session artifacts. It never generates text or calls an API.
export class RecordedCodexProvider {
  constructor({ sourceDir, flow }) {
    if (!sourceDir || !['baseline', 'pipeline'].includes(flow)) throw new Error('sourceDir and baseline|pipeline flow are required');
    this.sourceDir = resolve(sourceDir); this.flow = flow; this.kind = 'recorded-codex';
  }
  async complete({ stage }) {
    if (!/^\d{2}-[a-z-]+\.json$/.test(stage)) throw new Error('Invalid stage filename');
    let directory = this.sourceDir;
    try { if ((await stat(join(directory, this.flow))).isDirectory()) directory = join(directory, this.flow); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    const raw = await readFile(join(directory, stage));
    if (raw.length > 5 * 1024 * 1024) throw new Error('Stage artifact exceeds 5 MiB');
    const artifact = JSON.parse(raw.toString('utf8').replace(/^\uFEFF/, ''));
    return { artifact, raw, source: `${this.flow}/${stage}`, externalApiCalls: 0 };
  }
}

export class UnconfiguredApiProvider {
  constructor() { this.kind = 'unconfigured-api'; }
  async complete() { throw new Error('No external API provider is configured. Use recorded-codex or manual prepare/respond.'); }
}
