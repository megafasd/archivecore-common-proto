// Fails when messages/ is not what proto/ generates: a proto was edited without
// running `npm run gen`, or a generated file was edited by hand.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const committed = join(root, 'messages');
const fresh = mkdtempSync(join(tmpdir(), 'common-proto-'));

const filesUnder = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true })
        .map((f) => String(f).replaceAll('\\', '/'))
        .filter((f) => statSync(join(dir, f)).isFile())
    : [];

try {
  execFileSync(process.execPath, [join(root, 'scripts', 'gen.mjs'), fresh], { stdio: 'ignore' });
  const names = new Set([...filesUnder(committed), ...filesUnder(fresh)]);
  const stale = [...names].filter((n) => {
    try {
      return !readFileSync(join(committed, n)).equals(readFileSync(join(fresh, n)));
    } catch {
      return true; // missing on one side
    }
  });
  if (stale.length) {
    console.error(`messages/ is out of date: ${stale.join(', ')}. Run npm run gen and commit the result.`);
    process.exit(1);
  }
  console.log(`messages/ matches proto/ (${names.size} files)`);
} finally {
  rmSync(fresh, { recursive: true, force: true });
}
