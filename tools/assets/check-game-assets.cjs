const {execFileSync} = require('node:child_process');
const {isGameAsset,threshold,verify} = require('./game-asset-policy.cjs');
const manifestPath = 'void-runner/asset-manifest.json';
// The last main commit before the policy. Unchanged legacy blobs are grandfathered.
const adoption = '1fbf256613435d388e2768993ab2884978acb50e';
async function check(previous, git = args => execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}), verifyRemote = verify) {
  const changed = git(['diff','--name-only','--no-renames','--diff-filter=AMT','-z',adoption,'HEAD','--']).split('\0').filter(isGameAsset);
  for (const file of changed) {
    if (/\.(vrpak|vrtex)$/i.test(file) || Number(git(['cat-file','-s','HEAD:'+file])) >= threshold) {
      throw Error(file+' belongs on R2. Use npm run asset:publish for public media or the private licensed build for packs.');
    }
  }
  const current = JSON.parse(git(['show','HEAD:'+manifestPath]));
  const before = JSON.parse(git(['show',previous+':'+manifestPath]));
  for (const [file,entry] of Object.entries(current)) {
    const old = before[file];
    if (!old || entry.key !== old.key || entry.sha256 !== old.sha256 || entry.size !== old.size) await verifyRemote(file,entry);
  }
}
module.exports = {check,adoption};
if (require.main===module) check(process.argv[2] || adoption).catch(error=>{console.error(error.message);process.exitCode=1;});
