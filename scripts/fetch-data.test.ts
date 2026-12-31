// node --test scripts/fetch-data.test.ts
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('a project.yml that is not YAML is reported with its repository', () => {
  const dir = mkdtempSync(join(tmpdir(), 'website-'));
  try {
    mkdirSync(join(dir, 'demo/docs/site'), { recursive: true });
    writeFileSync(join(dir, 'demo/docs/site/project.yml'), 'schema: 1\ntagline: "open quote\n');
    const run = spawnSync(
      process.execPath,
      [join(import.meta.dirname, 'fetch-data.ts'), '--local', dir, '--only', 'amigo-labs/demo', '--offline'],
      { encoding: 'utf8' },
    );
    assert.equal(run.status, 1);
    assert.match(run.stderr, /amigo-labs\/demo\/docs\/site\/project\.yml is not valid:/);
    assert.doesNotMatch(run.stderr, /\n\s+at /);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
