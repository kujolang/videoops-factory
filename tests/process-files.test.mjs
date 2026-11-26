import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { command } from '../src/process.mjs';
import { copyVerifiedAsset, digestFile, readText } from '../src/files.mjs';

test('command preserves UTF-8 and counts combined output bytes', async () => {
  const args = ['-e', "process.stdout.write('é'); process.stderr.write('ö');"];
  assert.deepEqual(await command(process.execPath, args, { maxBytes: 4 }), { out: 'é', err: 'ö', code: 0 });
  await assert.rejects(command(process.execPath, args, { maxBytes: 3 }), /exceeded output limit/);
});

test('command accepts an explicit environment and terminates a timed-out child', { timeout: 5000 }, async () => {
  const name = 'VIDEOOPS_TEST_AMBIENT';
  const previous = process.env[name];
  process.env[name] = 'ambient-only';
  try {
    const result = await command(process.execPath, ['-e', 'console.log(process.env.PASSED, process.env.VIDEOOPS_TEST_AMBIENT)'],
      { inheritEnv: false, env: { PASSED: 'explicit' } });
    assert.equal(result.out.trim(), 'explicit undefined');
  } finally {
    if (previous === undefined) delete process.env[name];
    else process.env[name] = previous;
  }
  await assert.rejects(command(process.execPath, ['-e', "process.on('SIGTERM',()=>{}); setInterval(()=>{},1000);"],
    { timeout: 150 }), /timed out/);
});

test('verified asset staging preserves bytes and refuses mismatches and replacement', async () => {
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'videoops-assets-'));
  const bytes = Buffer.from('exact bytes é\n');
  try {
    const source = path.join(scratch, 'source'), output = path.join(scratch, 'destination');
    await fs.writeFile(source, bytes);
    const sha = createHash('sha256').update(bytes).digest('hex');
    assert.equal(await digestFile(source), sha);
    assert.equal(await readText(source, bytes.length), bytes.toString('utf8'));
    await assert.rejects(readText(source, bytes.length - 1), /byte limit/);
    await assert.rejects(copyVerifiedAsset(source, output, '0'.repeat(64)), /checksum mismatch/);
    await assert.rejects(fs.stat(output), { code: 'ENOENT' });
    await copyVerifiedAsset(source, output, sha);
    await assert.rejects(copyVerifiedAsset(source, output, sha), { code: 'EEXIST' });
    assert.deepEqual(await fs.readFile(output), bytes);
    assert.deepEqual((await fs.readdir(scratch)).sort(), ['destination', 'source']);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});
