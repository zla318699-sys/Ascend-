/** Stands where Vercel stands, in front of the containers, and does to them what Vercel's documentation says it does:
 *  - a request body over 4.5 MB is refused,
 *  - a container is frozen as soon as none of its requests is open, and wakes with the next one,
 *  - a request ends after 300 seconds,
 *  - the visitor's address is written by the host, whatever the visitor claims.
 *  With several containers each takes its turn, so two requests of one person rarely meet the same memory or disk.
 *  Usage: node front.mjs name=http://localhost:8301 [name=...] ; pages on https 8443, the database's knocks on http 8444. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LIMIT = 4.5 * 1000 * 1000, LONGEST = 300_000, SETTLE = 50;

class Server {
  constructor(given) {
    const cut = given.indexOf('=');
    Object.assign(this, { name: given.slice(0, cut), address: given.slice(cut + 1), open: 0, asleep: false, naps: 0, slept: 0, since: 0 });
  }
  docker(verb) { execFileSync('docker', [verb, this.name], { stdio: 'ignore' }); }
  take() {
    clearTimeout(this.timer);
    this.open += 1;
    if (!this.asleep) return;
    this.docker('unpause');
    this.asleep = false; this.slept += Date.now() - this.since;
  }
  leave() {
    this.open -= 1;
    if (this.open === 0) this.timer = setTimeout(() => { this.docker('pause'); this.asleep = true; this.naps += 1; this.since = Date.now(); }, SETTLE);
  }
}

const servers = process.argv.slice(2).map((given) => new Server(given)), began = Date.now();
let next = 0, requests = 0, refused = 0, longest = 0, failed = 0;

function handle(request, response) {
  requests += 1;
  if (Number(request.headers['content-length'] ?? 0) > LIMIT) {
    refused += 1;
    response.writeHead(413, { 'content-type': 'text/plain', connection: 'close' }).end('FUNCTION_PAYLOAD_TOO_LARGE');
    return;
  }
  const started = Date.now(), server = servers[next++ % servers.length];
  server.take();
  let over = false;
  const done = () => { if (over) return; over = true; longest = Math.max(longest, Date.now() - started); server.leave(); };
  const headers = { ...request.headers, 'x-forwarded-for': request.socket.remoteAddress.replace('::ffff:', ''), 'x-forwarded-proto': 'https' };
  const onward = http.request(new URL(request.url, server.address), { method: request.method, headers, timeout: LONGEST }, (answer) => {
    answer.on('close', done);
    // The host lets the work go on when the visitor has left, or leaves now.
    if (response.destroyed) { answer.resume(); return; }
    response.on('close', () => answer.resume());
    response.writeHead(answer.statusCode, answer.headers);
    answer.pipe(response);
  });
  onward.on('timeout', () => onward.destroy(new Error('FUNCTION_INVOCATION_TIMEOUT')));
  onward.on('error', (error) => { failed += 1; if (!response.headersSent) response.writeHead(502); response.end(String(error)); done(); });
  request.pipe(onward);
}

const folder = mkdtempSync(join(tmpdir(), 'ascend-front-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost', '-keyout', join(folder, 'k'), '-out', join(folder, 'c')], { stdio: 'ignore' });
https.createServer({ key: readFileSync(join(folder, 'k')), cert: readFileSync(join(folder, 'c')) }, handle).listen(8443);
http.createServer(handle).listen(8444, '0.0.0.0');
const tell = () => {
  const now = Date.now(), life = (now - began) / 1000;
  const each = servers.map((s) => `${s.name}: frozen ${Math.round(((s.slept + (s.asleep ? now - s.since : 0)) / 1000 / life) * 100)}% in ${s.naps} naps`);
  console.log(`${requests} requests in ${life.toFixed(0)} s, ${refused} too large, ${failed} failed, longest ${(longest / 1000).toFixed(1)} s | ${each.join(' | ')}`);
};
setInterval(tell, 10_000);
process.on('SIGTERM', () => { tell(); for (const s of servers) if (s.asleep) s.docker('unpause'); process.exit(0); });
console.log(`https://localhost:8443 -> ${servers.map((s) => s.address).join(', ')}`);
