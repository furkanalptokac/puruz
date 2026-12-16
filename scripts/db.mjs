import { database } from './database.mjs';

try {
  await database(process.argv[2]);
} catch (error) {
  console.error('[puruz]', error.message);
  process.exitCode = 1;
}
