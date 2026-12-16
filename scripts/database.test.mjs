import { test } from 'node:test';
import assert from 'node:assert/strict';
import { database, engine } from './database.mjs';

test('Docker is the default, shell overrides .env, unknown engines fail closed', () => {
  assert.equal(engine({}, () => ''), 'docker');
  assert.equal(engine({}, () => 'CONTAINER_ENGINE="podman" # rootless'), 'podman');
  assert.equal(engine({ CONTAINER_ENGINE: 'docker' }, () => 'CONTAINER_ENGINE=podman'), 'docker');
  assert.throws(() => engine({ CONTAINER_ENGINE: 'other' }), /docker or podman/);
});

for (const runtime of ['docker', 'podman']) {
  test(`${runtime} waits for TCP readiness and preserves volumes on shutdown`, async () => {
    const calls = [];
    const run = (name, args) => {
      assert.equal(name, runtime);
      calls.push(args);
      return { status: calls.length === 2 ? 1 : 0 };
    };
    await database('up', runtime, run, async () => {});
    await database('down', runtime, run);
    assert.deepEqual(calls[0], ['compose', 'up', '-d', 'postgres']);
    assert.match(calls[1].at(-1), /pg_isready -h 127\.0\.0\.1/);
    assert.deepEqual(calls[1], calls[2]);
    assert.deepEqual(calls[3], ['compose', 'down']);
  });
}

test('unavailable provider and unhealthy database never trigger fallback', async () => {
  await assert.rejects(database('up', 'podman', name => {
    assert.equal(name, 'podman');
    return { status: null };
  }), /podman compose up/);
  await assert.rejects(database('up', 'docker', (name, args) => {
    assert.equal(name, 'docker');
    return { status: args[1] === 'up' ? 0 : 1 };
  }, async () => {}), /did not become ready/);
});
