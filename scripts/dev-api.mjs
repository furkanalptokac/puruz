#!/usr/bin/env node
/**
 * IDE-independent dev runner for Pürüz Spring Boot API:
 * 1. Ensures PostgreSQL is running via Docker Compose.
 * 2. Starts Spring Boot (`mvn spring-boot:run`) with spring-boot-devtools active.
 * 3. Watches `apps/api/src` and runs `mvn compile -q` on changes so DevTools hot-restarts in ~1s.
 */

import { spawn, spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = process.cwd();
const apiDir = resolve(rootDir, 'apps/api');
const srcDir = resolve(apiDir, 'src');

console.log('[puruz] Ensuring PostgreSQL is running...');
const dbResult = spawnSync('docker', ['compose', 'up', '-d', '--wait'], {
  cwd: rootDir,
  stdio: 'inherit',
});
if (dbResult.status !== 0) {
  console.error('[puruz] Failed to start PostgreSQL. Is Docker Desktop running?');
  process.exit(1);
}

console.log('[puruz] Starting Spring Boot API with auto-reload...');
const spring = spawn('mvn', ['spring-boot:run'], {
  cwd: apiDir,
  stdio: 'inherit',
});

let debounceTimer = null;
let compiling = false;
let pendingCompile = false;

function triggerCompile() {
  if (compiling) {
    pendingCompile = true;
    return;
  }
  compiling = true;
  console.log('\n[puruz] Change detected — recompiling for DevTools hot-reload...');
  const compile = spawn('mvn', ['compile', '-q'], {
    cwd: apiDir,
    stdio: 'inherit',
  });
  compile.on('exit', (code) => {
    compiling = false;
    if (code === 0) {
      console.log('[puruz] Recompiled — Spring Boot DevTools is restarting...');
    } else {
      console.error('[puruz] Compile failed (fix errors and save again).');
    }
    if (pendingCompile) {
      pendingCompile = false;
      triggerCompile();
    }
  });
}

const watcher = watch(srcDir, { recursive: true }, (_eventType, filename) => {
  if (!filename) return;
  if (filename.endsWith('~') || filename.startsWith('.')) return;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(triggerCompile, 400);
});

function shutdown() {
  watcher.close();
  spring.kill('SIGINT');
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

spring.on('exit', (code) => {
  watcher.close();
  process.exit(code ?? 0);
});
