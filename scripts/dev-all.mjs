#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';
import { engine } from './database.mjs';
import { compactApiEnv, formatLine } from './dev-log.mjs';

const windows = process.platform === 'win32';
const verbose = process.argv.includes('--verbose');
const children = new Set();
let stopping = false;

function log(name, line, output = process.stdout) {
  const color = output.isTTY && !process.env.NO_COLOR && output.hasColors();
  const formatted = formatLine(name, line, { color, verbose });
  if (formatted) output.write(formatted + '\n');
}

function apiPort() {
  // Only read the port. Backend credentials must stay out of the Vite processes.
  const env = existsSync('.env') ? readFileSync('.env', 'utf8') : '';
  const port = Number(process.env.SERVER_PORT ?? env.match(/^SERVER_PORT[ \t]*=(.*)$/m)?.[1] ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || [5173, 5174].includes(port)) {
    throw new Error('Set SERVER_PORT to a valid port other than 5173 or 5174.');
  }
  return port;
}

async function running({ url, matches }) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000), redirect: 'manual' });
    if (response.ok && matches(await response.text())) return true;
  } catch (error) {
    if (error.cause?.code === 'ECONNREFUSED') return false;
    throw new Error(`Could not verify the service at ${url}. Check the port and try again.`);
  }
  throw new Error(`${url} is in use by another application. Free the port and try again.`);
}

// /api/v1/health identifies the API. Actuator also checks its database connection.
async function checkDatabase(api) {
  const url = new URL('/actuator/health', api.url);
  const response = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: 'manual' })
    .catch(() => null);
  if (!response?.ok || (await response.json()).status !== 'UP') {
    throw new Error(`API health check failed at ${url}. Check PostgreSQL with "${engine()} compose ps".`);
  }
}

function shutdown(error) {
  if (stopping) return;
  stopping = true;
  if (error) {
    log('puruz', `ERROR ${error.message}`, process.stderr);
    process.exitCode = 1;
  } else if (children.size) {
    log('puruz', 'Stopping managed processes. PostgreSQL stays up.');
  }
  // Each process group includes its own Maven/Java or pnpm/Vite descendants.
  for (const child of children) {
    if (!child.pid) continue;
    if (windows) {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch (err) {
        if (err.code !== 'ESRCH') log('puruz', `ERROR ${err.message}`, process.stderr);
      }
    }
  }
}

function start({ name, command, args }) {
  if (name !== 'api') log(name, 'Starting…');
  const child = spawn(command, args, {
    env: name === 'api' && !verbose ? { ...compactApiEnv, ...process.env } : process.env,
    detached: !windows,
    shell: windows,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  children.add(child);
  for (const [stream, output] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
    createInterface({ input: stream }).on('line', line => {
      if (!stopping) log(name, line, output);
    });
  }
  child.once('error', error => shutdown(new Error(`${name} failed to start: ${error.message}`)));
  child.once('exit', (code, signal) => {
    shutdown(new Error(`${name} stopped (${signal ?? code}). See its logs above.`));
    children.delete(child);
  });
}

async function ensureReady(service) {
  if (stopping || service.active) return;
  start(service);
  const deadline = Date.now() + 120_000;
  while (!stopping) {
    await sleep(350);
    if (stopping || await running(service)) return;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${service.url}.`);
  }
}

async function main() {
  const api = {
    name: 'api', url: `http://localhost:${apiPort()}/api/v1/health`,
    command: process.execPath, args: ['scripts/dev-api.mjs'],
    matches: body => {
      const health = JSON.parse(body);
      return health.service === 'puruz-api' && health.status === 'UP';
    },
  };
  const frontends = [
    { name: 'web', url: 'http://localhost:5173/', marker: 'puruz_theme' },
    { name: 'widget', url: 'http://localhost:5174/demo/index.html', marker: 'Zumboliva Nebula' },
  ].map(service => ({
    ...service, command: 'pnpm', args: ['--filter', `@puruz/${service.name}`, 'dev'],
    matches: body => body.includes('/@vite/client') && body.includes(service.marker),
  }));

  // Check every port before launching anything, including Compose.
  engine();
  const services = [api, ...frontends];
  await Promise.all(services.map(async service => {
    service.active = await running(service);
  }));

  // dev-api owns PostgreSQL startup and the Spring DevTools watcher.
  await ensureReady(api);
  if (stopping) return;
  await checkDatabase(api);
  await Promise.all(frontends.map(ensureReady));
  if (stopping) return;
  process.stdout.write('\n');
  const width = services.some(service => service.active) ? 'Already running'.length : 'Ready'.length;
  for (const service of services) {
    const status = service.active ? 'Already running' : 'Ready';
    log(service.name, `${status.padEnd(width)} · ${service.url}`);
  }
  if (children.size) log('puruz', 'Ctrl+C stops the services started here. PostgreSQL stays up.');
  process.stdout.write('\n');
}

process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());
main().catch(shutdown);
