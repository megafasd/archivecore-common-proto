// Fails when ts/ is not what proto/ generates: a proto was edited without
// running `npm run gen`, or a generated file was edited by hand.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const committed = join(root, 'ts');
const fresh = mkdtempSync(join(tmpdir(), 'common-proto-'));
try {
  execFileSync(process.execPath, [join(root, 'scripts', 'gen.mjs'), fresh], { stdio: 'ignore' });
  const names = new Set([...readdirSync(committed), ...readdirSync(fresh)]);
  const stale = [...names].filter((n) => {
    try {
      return !readFileSync(join(committed, n)).equals(readFileSync(join(fresh, n)));
    } catch {
      return true; // missing on one side
    }
  });
  if (stale.length) {
    console.error(`ts/ is out of date: ${stale.join(', ')}. Run npm run gen and commit the result.`);
    process.exit(1);
  }
  console.log(`ts/ matches proto/ (${names.size} files)`);
} finally {
  rmSync(fresh, { recursive: true, force: true });
}
