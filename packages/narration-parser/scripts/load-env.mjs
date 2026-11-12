// Dev-only: loads .env from this package, then from the repo root. Values already in the
// environment win, and a missing file is fine.
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';

export function loadEnv() {
  for (const path of ['../.env', '../../../.env']) {
    try {
      process.loadEnvFile(fileURLToPath(new URL(path, import.meta.url)));
    } catch {
      // no file at this location
    }
  }
}
