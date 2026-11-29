const { execFileSync } = require('node:child_process');

const base = process.argv[2];
if (!base || !/^[a-f0-9]{7,64}$/.test(base)) {
  throw Error('Usage: node tools/assets/check-large-files.cjs <base commit SHA>');
}
const threshold = 256 * 1024;
// Add exact repo paths here for approved exceptions that need to live in Git.
const allowList = new Set();
const git = args => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
const added = git(['diff', '--no-renames', '--diff-filter=A', '--name-only', '-z', base, 'HEAD']).split('\0').filter(Boolean);

for (const file of added) {
  if (allowList.has(file)) continue;
  const size = Number(git(['cat-file', '-s', 'HEAD:' + file]));
  if (size > threshold) {
    console.error(file + ' (' + size + ' bytes) exceeds 256 KiB. Use tools/assets/r2-sync.cjs for eligible public assets or document an approved Git exception.');
    process.exitCode = 1;
  }
}
