import { constants, createWriteStream, promises as fs } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

async function openRegular(file) {
  const handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile()) throw new Error('Expected a regular file');
    return { handle, size: stat.size };
  } catch (error) {
    await handle.close();
    throw error;
  }
}

export async function readText(file, maximum) {
  return (await readBytes(file, maximum)).toString('utf8');
}

export async function readBytes(file, maximum) {
  const { handle, size } = await openRegular(file);
  try {
    if (size > maximum) throw new Error('File exceeds its byte limit');
    const bytes = Buffer.allocUnsafe(size);
    let offset = 0;
    while (offset < size) {
      const { bytesRead } = await handle.read(bytes, offset, size - offset, offset);
      if (bytesRead === 0) throw new Error('File changed while reading');
      offset += bytesRead;
    }
    return bytes;
  } finally {
    await handle.close();
  }
}

export async function digestFile(file) {
  const { handle } = await openRegular(file);
  try {
    const hash = createHash('sha256');
    for await (const chunk of handle.createReadStream({ autoClose: false })) hash.update(chunk);
    return hash.digest('hex');
  } finally {
    await handle.close();
  }
}

export async function copyVerifiedAsset(source, destination, expected) {
  const temporary = destination+'.tmp-'+randomUUID();
  const { handle } = await openRegular(source);
  const hash = createHash('sha256');
  const compare = new Transform({
    transform(chunk, encoding, done) {
      hash.update(chunk);
      done(null, chunk);
    },
  });
  let staged = false;
  const writer = createWriteStream(temporary, { flags: 'wx', mode: 0o600 });
  writer.once('open', () => { staged = true; });
  try {
    await pipeline(handle.createReadStream({ autoClose: false }), compare, writer);
    if (hash.digest('hex') !== expected) throw new Error('Asset checksum mismatch');
    await fs.link(temporary, destination);
  } finally {
    await handle.close();
    if (staged) await fs.unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
}
