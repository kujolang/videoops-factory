import {AsyncLocalStorage} from 'node:async_hooks';
export const execution=new AsyncLocalStorage();
import { spawn } from 'node:child_process';

export function command(bin, args, {
  cwd, env = {}, inheritEnv = true, input = '', timeout = 600000,
  maxBytes = 4000000, allowNonzero = false, binary = false, signal: abort=execution.getStore(),
} = {}) {
  return new Promise((resolve, reject) => {
    abort?.throwIfAborted();
    const group = process.platform !== 'win32';
    const child = spawn(bin, args, {
      cwd, env: inheritEnv ? { ...process.env, ...env } : env,
      detached: group, stdio: ['pipe', 'pipe', 'pipe'],
    });
    const stdout = [], stderr = [];
    let bytes = 0, failure, escalation;
    function signal(name) {
      if (!child.pid) return;
      try {
        if (group) process.kill(-child.pid, name);
        else child.kill(name);
      } catch (error) {
        if (error.code !== 'ESRCH' && !failure) failure = error;
      }
    }
    function stop(error) {
      if (failure) return;
      failure = error;
      signal('SIGTERM');
      escalation = setTimeout(() => signal('SIGKILL'), 1000);
    }
    const cancel = () => stop(new Error("Cancelled"));
    abort?.addEventListener("abort",cancel,{once:true});
    const deadline = setTimeout(() => stop(new Error('Command timed out')), timeout);
    function capture(chunks, chunk) {
      if (failure) return;
      bytes += chunk.length;
      if (bytes > maxBytes) stop(new Error('Command exceeded output limit'));
      else chunks.push(chunk);
    }
    function clearTimers() {
      abort?.removeEventListener("abort",cancel);
      clearTimeout(deadline);
      clearTimeout(escalation);
    }
    child.stdout.on('data', chunk => capture(stdout, chunk));
    child.stderr.on('data', chunk => capture(stderr, chunk));
    child.stdin.on('error', () => {});
    child.on('error', error => { clearTimers(); reject(error); });
    child.on('close', code => {
      clearTimers();
      if (failure) {
        if (group) signal('SIGKILL');
        reject(failure);
        return;
      }
      const out = binary ? Buffer.concat(stdout) : Buffer.concat(stdout).toString('utf8');
      const err = Buffer.concat(stderr).toString('utf8');
      if (code !== 0 && !allowNonzero) reject(new Error(`${bin} failed (${code}): ${err.slice(-2500)}`));
      else resolve({ out, err, code });
    });
    child.stdin.end(input);
  });
}
