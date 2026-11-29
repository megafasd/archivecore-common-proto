// Generates TypeScript types and NestJS decorators from proto/**/*.proto with ts-proto.
// Output mirrors the proto tree: proto/<domain_x>/<entity>/<entity>_service.proto
// -> messages/<domain_x>/<entity>/<entity>_service.ts.
// Uses the protoc binary bundled in grpc-tools, so no host install is needed.
//   node scripts/gen.mjs [outDir]   (default: messages/)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '..');
const isWin = process.platform === 'win32';

// grpc-tools is pinned to 1.12.4: the protoc bundled with 1.13 segfaults on Windows.
const protoc = join(require.resolve('grpc-tools/package.json'), '..', 'bin', isWin ? 'protoc.exe' : 'protoc');
const plugin = join(root, 'node_modules', '.bin', isWin ? 'protoc-gen-ts_proto.cmd' : 'protoc-gen-ts_proto');
const protoDir = join(root, 'proto');
const outDir = resolve(process.argv[2] ?? join(root, 'messages'));
const files = readdirSync(protoDir, { recursive: true })
  .map((f) => String(f).replaceAll('\\', '/'))
  .filter((f) => f.endsWith('.proto'))
  .sort();

// Start clean, so a removed or moved proto leaves no stale .ts behind.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
execFileSync(
  protoc,
  [
    `--plugin=protoc-gen-ts_proto=${plugin}`,
    `--ts_proto_out=${outDir}`,
    // Both layers import these files; changing an option changes every service.
    '--ts_proto_opt=nestJs=true,forceLong=number,addGrpcMetadata=false',
    `-I${protoDir}`,
    ...files.map((f) => join(protoDir, f)),
  ],
  { stdio: 'inherit' },
);
console.log(`Generated ${files.length} protos -> ${relative(root, outDir) || outDir}`);
