import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseEnv } from 'node:util';

export function engine(env = process.env, file = () => existsSync('.env') ? readFileSync('.env', 'utf8') : '') {
  const name = env.CONTAINER_ENGINE ?? parseEnv(file()).CONTAINER_ENGINE ?? 'docker';
  if (!['docker', 'podman'].includes(name)) {
    throw new Error('Set CONTAINER_ENGINE to docker or podman.');
  }
  return name;
}

export async function database(action, runtime = engine(), run = spawnSync, wait = sleep) {
  if (!['up', 'down'].includes(action)) throw new Error('Expected up or down.');
  const args = action === 'up' ? ['up', '-d', 'postgres'] : ['down'];
  const result = run(runtime, ['compose', ...args], { stdio: 'inherit' });
  if (result.status !== 0) {
    throw new Error(`Failed to run ${runtime} compose ${action}. Check the engine and Compose provider.`);
  }
  if (action === 'down') return;

  // The initial PostgreSQL setup server listens only on a Unix socket.
  // Probe TCP instead of depending on provider-specific "up --wait" support.
  for (let attempt = 0; attempt < 60; attempt++) {
    const probe = run(runtime, ['compose', 'exec', '-T', 'postgres', 'sh', '-c',
      'pg_isready -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'],
      { stdio: 'ignore', timeout: 5000 });
    if (probe.status === 0) return;
    await wait(1000);
  }
  throw new Error(`PostgreSQL did not become ready. Check "${runtime} compose logs postgres".`);
}
