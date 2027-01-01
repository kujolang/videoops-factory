import http from 'node:http';
import { createHash } from 'node:crypto';
import { promises as fs, constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RUNS = path.join(ROOT, '.runtime/runs');
const validId = value => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value);
const loopback = new Set(['127.0.0.1', '[::1]', 'localhost']);
const stateLimit = 1024 * 1024;
const eventLimit = 8 * 1024 * 1024;
const summaryCacheLimit = 512;
const types = { '.vtt':'text/vtt', '.mp4': 'video/mp4', '.webm': 'video/webm', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.otf': 'font/otf', '.ttf': 'font/ttf', '.json': 'application/json', '.jsonl': 'text/plain; charset=utf-8' };

async function checkRoot(root) {
  const rootRelative = path.relative(ROOT, root);
  if (rootRelative.startsWith('..') || path.isAbsolute(rootRelative)) throw new Error('Invalid root');
  let ancestor = ROOT;
  for (const segment of rootRelative.split(path.sep).filter(Boolean)) {
    ancestor = path.join(ancestor, segment);
    const stat = await fs.lstat(ancestor);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      throw Object.assign(new Error('Invalid root'), { status: 404 });
    }
  }
}

async function openConfined(root, relative, { includeStamp = false } = {}) {
  const segments = relative.split('/');
  if (segments.some(part => !part || part === '.' || part === '..' || part.includes('\\') || part.includes('\0'))) {
    throw Object.assign(new Error('Invalid path'), { status: 400 });
  }
  await checkRoot(root);
  let current = root;
  let before;
  for (let index = 0; index < segments.length; index++) {
    current = path.join(current, segments[index]);
    const final = index === segments.length - 1;
    before = await fs.lstat(current, { bigint: includeStamp && final });
    const expectedType = final ? before.isFile() : before.isDirectory();
    if (!expectedType || before.isSymbolicLink()) {
      throw Object.assign(new Error('Not a regular file'), { status: 404 });
    }
  }
  const handle = await fs.open(current, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat({ bigint: includeStamp });
    if (!stat.isFile() || stat.ino !== before.ino || stat.dev !== before.dev) {
      throw Object.assign(new Error('Artifact changed while opening'), { status: 409 });
    }
    return { handle, size: Number(stat.size), stat };
  } catch (error) {
    await handle.close();
    throw error;
  }
}

async function readOpened(handle, size, maximum) {
  if (size > maximum) throw Object.assign(new Error('Artifact exceeds the viewer limit'), { status: 413 });
  const data = Buffer.allocUnsafe(size);
  let offset = 0;
  while (offset < size) {
    const { bytesRead } = await handle.read(data, offset, size - offset, offset);
    if (bytesRead === 0) throw Object.assign(new Error('Artifact changed while reading'), { status: 409 });
    offset += bytesRead;
  }
  return data;
}

async function readFile(root, relative, maximum) {
  const { handle, size } = await openConfined(root, relative);
  try {
    return await readOpened(handle, size, maximum);
  } finally {
    await handle.close();
  }
}

function parseState(raw, id) {
  const state = JSON.parse(raw.toString('utf8'));
  if (!state || typeof state !== 'object' || Array.isArray(state)) throw new Error('Invalid run state');
  return { ...state, id };
}

// The Floor displays recorded decisions only. Canonical status rechecks the
// candidate and review evidence before any promotion.
async function recordedReview(id, state) {
  const unavailable = { unavailable: true };
  try {
    const read = async relative => JSON.parse(await readFile(RUNS, id + '/' + relative, stateLimit));
    const { active, decisions } = await read('review/runtime/ledger.json');
    const expected = state.planHash ? state.sha256 : (await read('output/metadata.json')).sha256;
    if (active.path !== state.output || !/^[a-f0-9]{64}$/.test(expected) || active.sha256 !== expected) return unavailable;
    const current = decisions.map(record => record.decision).filter(d => d.candidate_sha256 === expected);
    const technical = current.findLast(d => d.technical !== 'NOT_REVIEWED')?.technical ?? 'NOT_REVIEWED';
    const playback = current.findLast(d => d.perceptual !== 'NOT_REVIEWED');
    let perceptual = playback?.perceptual ?? 'NOT_REVIEWED';
    if (!['PASS', 'FAIL', 'NOT_REVIEWED'].includes(technical) ||
        !['PASS', 'FAIL', 'NOT_REVIEWED', 'REVIEW_INCOMPLETE'].includes(perceptual)) return unavailable;
    if (perceptual === 'PASS' && !active.mandatory_capabilities.every(
      capability => playback.reviewer.capabilities_exercised.includes(capability)
    )) perceptual = 'REVIEW_INCOMPLETE';
    return { sha256: expected, technical, perceptual };
  } catch (error) {
    if (error.code === 'ENOENT' || error.status || error instanceof SyntaxError || error instanceof TypeError)
      return unavailable;
    throw error;
  }
}

async function readState(id) {
  return parseState(await readFile(RUNS, `${id}/state.json`, stateLimit), id);
}

const fileStamp = stat => `${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeNs}:${stat.ctimeNs}`;

async function readSummary(id, cache) {
  const { handle, size, stat } = await openConfined(RUNS, `${id}/state.json`, { includeStamp: true });
  try {
    const stamp = fileStamp(stat);
    const cached = cache.get(id);
    if (cached?.stamp === stamp) return cached.summary;
    cache.delete(id);
    const state = parseState(await readOpened(handle, size, stateLimit), id);
    if (fileStamp(await handle.stat({ bigint: true })) !== stamp) {
      throw Object.assign(new Error('Run state changed while reading'), { status: 409 });
    }
    const summary = {
      id,
      title: typeof state.title === 'string' ? state.title : '',
      status: typeof state.status === 'string' ? state.status : '',
      startedAt: typeof state.startedAt === 'string' ? state.startedAt : '',
    };
    if (summary.title.length + summary.status.length + summary.startedAt.length <= 1024) {
      if (cache.size === summaryCacheLimit) cache.delete(cache.keys().next().value);
      cache.set(id, { stamp, summary });
    }
    return summary;
  } finally {
    await handle.close();
  }
}

async function listStates(summaryCache) {
  let entries;
  try {
    await checkRoot(RUNS);
    entries = await fs.readdir(RUNS, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const candidates = entries.filter(entry => entry.isDirectory() && validId(entry.name));
  const states = [];
  const batchSize = 8;
  for (let index = 0; index < candidates.length; index += batchSize) {
    const batch = await Promise.all(candidates.slice(index, index + batchSize).map(
      entry => (summaryCache ? readSummary(entry.name, summaryCache) : readState(entry.name))
        .catch(() => null),
    ));
    states.push(...batch.filter(Boolean));
  }
  return states.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)));
}

function json(res, status, value, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(value));
}
async function sendFile(req, res, root, relative, trusted = false) {
  const { handle, size } = await openConfined(root, relative);
  try {
    const headers = { 'Content-Type': types[path.extname(relative).toLowerCase()] || 'text/plain; charset=utf-8', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    if (!trusted) headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
    let start = 0, end = size - 1, status = 200;
    if (req.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (!match || (!match[1] && !match[2])) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); res.end(); return; }
      start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); res.end(); return; }
      status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    }
    headers['Content-Length'] = Math.max(0, end - start + 1);
    res.writeHead(status, headers);
    if (req.method === 'HEAD' || size === 0) { res.end(); return; }
    const stream = handle.createReadStream({ start, end, autoClose: false });
    await new Promise((resolve, reject) => { stream.on('error', reject); res.on('finish', resolve); res.on('close', () => { stream.destroy(); resolve(); }); stream.pipe(res); });
  } finally { await handle.close(); }
}
export async function serve({ port = 4381, host = '127.0.0.1' } = {}) {
  if (host === 'localhost') host = '127.0.0.1';
  if (host !== '127.0.0.1' && host !== '::1') throw new Error('Viewer must bind to loopback');
  const summaryCache = new Map();
  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    try {
      const authority = req.headers.host?.toLowerCase();
      if (![...loopback].some(local => authority === local || authority === `${local}:${server.address()?.port}`)) {
        json(res, 421, { error: 'Viewer requires a loopback HTTP host' });
        return;
      }
      if (!['GET', 'HEAD'].includes(req.method)) { res.setHeader('Allow', 'GET, HEAD'); json(res, 405, { error: 'Read-only viewer' }); return; }
      const queryStart = req.url.indexOf('?');
      const pathname = decodeURIComponent(queryStart === -1 ? req.url : req.url.slice(0, queryStart));
      if (pathname === '/') { const html = await fs.readFile(path.join(ROOT, 'web/index.html')); res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(req.method === 'HEAD' ? undefined : html); return; }
      if (pathname === '/api/runs') {
        const query = new URLSearchParams(queryStart === -1 ? '' : req.url.slice(queryStart + 1));
        json(res, 200, await listStates(query.get('view') === 'summary' ? summaryCache : null));
        return;
      }
      const run = /^\/api\/runs\/([^/]+)$/.exec(pathname);
      if (run && validId(run[1])) {
        const id = run[1];
        const rawState = await readFile(RUNS, `${id}/state.json`, stateLimit);
        const state = parseState(rawState, id);
        const log = await readFile(RUNS, `${id}/events.jsonl`, eventLimit).catch(error => {
          if (error.code === 'ENOENT') return Buffer.alloc(0);
          throw error;
        });
        if (state.output && state.finishedAt) {
          state.recordedReview = await recordedReview(id, state);
        }
        const revision = createHash('sha256').update(`videoops-detail-v1\0${id}\0${rawState.length}\0`)
          .update(rawState).update(JSON.stringify(state.recordedReview??null)).update(log).digest('hex');
        const tag = `"${revision}"`;
        const condition = req.headers['if-none-match']?.trim();
        // Parse quoted tags together so commas inside opaque values are data.
        const tags = condition?.match(/(?:W\/)?"[\x21\x23-\x7e\x80-\xff]*"/g) || [];
        if (condition === '*' || tags.some(value => value.replace(/^W\//, '') === tag)) {
          res.writeHead(304, { ETag: tag, 'Cache-Control': 'no-store' });
          res.end();
          return;
        }
        const events = log.toString('utf8').split('\n').filter(Boolean).flatMap(line => {
          try { return [JSON.parse(line)]; } catch { return []; }
        });
        json(res, 200, { state, events }, { ETag: tag });
        return;
      }
      const artifact = /^\/artifacts\/([^/]+)\/(.+)$/.exec(pathname);
      if (artifact && validId(artifact[1])) { await sendFile(req, res, RUNS, `${artifact[1]}/${artifact[2]}`); return; }
      if (pathname.startsWith('/assets/')) { await sendFile(req, res, path.join(ROOT, 'assets'), pathname.slice(8), true); return; }
      json(res, 404, { error: 'Not found' });
    } catch (error) {
      if (res.headersSent) { res.destroy(); return; }
      json(res, error instanceof URIError ? 400 : error.status || (error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 500), { error: 'Unable to read requested artifact' });
    }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, host, resolve); });
  return server;
}
