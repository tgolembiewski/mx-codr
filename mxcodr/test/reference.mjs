// The frozen copy the harness's parity test compares with (parity.test.mjs; spikes/studio-pro-ext/docs/readability/
// node.md, "Round 2"): the bundle (mxcodr/) at REF_COMMIT, read from git into a scratch folder once per test process.
// null when git or the commit is not there (a mirror of this repository has other commit ids: the parity test skips).
// A commit that changes what the bundle does, between two refactor steps, moves REF_COMMIT instead of listing changes.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// the readability refactor's round 2, harness area: the bundle at its start (c478827d), moved to 8efe6368 after the
// step that split tests/film.mjs and the skill gate into parts (bundle 2026.11.21.3, the app's file set changed)
// live.104: moved to the last commit of the red-team fixes (bundle 2026.11.21.4: tests/film.mjs runs ffmpeg and taskkill
// by their full paths)
// live.105: moved to the unsaved-changes bar's commit (bundle 2026.11.21.5: the live rule's conflict and save bullets),
// then to its follow-up (91a36b84: the save bullet a pointer only)
// live.106: moved to the drift commit (bundle 2026.11.21.6: the live rule's no change / drift / verify bullet)
// live.107: moved to bundle 2026.11.22.1's commit (9536189c: the module-structure skill's example folder and the theme
// frames' note in neutral words)
// live.111: moved to bundle 2026.11.22.2's commit (6bdb2ed8: the live rule's test app bullet and the durable-tests
// skill's clean-seed lines), then to bundle 2026.11.22.3's (67667721: the test app's log in the rule and the live edits)
// live.117: moved to bundle 2026.11.23.1's commit (472c1d2c: mxcli 0.33.1, PIN and its digests)
// live.118: moved to bundle 2026.11.23.2's commit (566983d8: the live rule's overlapping-entities bullet)
// live.124: moved to bundle 2026.11.24.1's commit (0c68b681: windowsHide: true on every child process the bundle starts)
// live.125: moved to bundle 2026.11.25.1's commit (2bbb1a0e: the native-mobile skill, its rule line and gate entry)
// then to its follow-up (48d3996b: the skill's testing section and the layout grid as guidance)
// live.128: moved to bundle 2026.11.27.1's commit (847816a4: the rule's and the live rule's Marketplace publishers)
// live.131: moved to bundle 2026.11.27.2's commit (00b35903: mxcli 0.34.0, PIN and its digests; the live rule's layout
// bullet; native-mobile's CE6089 row)
// live.132: moved to bundle 2026.11.27.3's commit (fdc1128d: the live rule's layout bullet names ./mxcodr-live layout)
// live.133: moved to bundle 2026.11.28.1's commit (b64f72a4: the naming-and-captions skill's caption polarity, the lint
// rule MXC001 and its install step)
// then to its follow-up (7c3b2a52: MXC001's tighter caption check and message)
// live.142: moved to bundle 2026.11.28.2's commit (60896bbe: the live rule's bullet on Studio Pro's Terminal agent)
// 2026-12-08: moved to the Own model commit (9d72184c: the skill gate's deny sentence and ownModelOn, lib/ownmodel.mjs)
// live.185: moved to LIVE 185's commit (1b18163d: the live rule's exec bullet opens with the dry run on a copy)
// live.186: moved to LIVE 186's commit (250ae820: the live rule's one tests affected run for a new spec file)
// live.187: moved to LIVE 187's commit (ff1f9461: SEC004-SEC008 in the lint bullet and app-security, check's dry run, Java at exec, Pi's scope)
export const REF_COMMIT = 'ff1f9461';
export const BUNDLE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let made;
/** The frozen bundle's folder (it holds overlay/, test/, install.sh), or null. */
export function reference() {
  if (made === undefined) made = extract(REF_COMMIT);
  return made;
}
function extract(commit) {
  const top = spawnSync('git', ['-C', BUNDLE_DIR, 'rev-parse', '--show-prefix'], { encoding: 'utf8' });
  if (top.status !== 0) return null;
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'mxcodr-harness-ref-')));
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } });
  const tar = path.join(dir, 'ref.tar');
  const a = spawnSync('git', ['-C', BUNDLE_DIR, 'archive', '-o', tar, commit, '--', `:(top)${top.stdout.trim()}`]);
  if (a.status !== 0) return null;
  const out = path.join(dir, 'mxcodr');
  fs.mkdirSync(out);
  const x = spawnSync('tar', ['-xf', tar, '-C', out]); // git archive run from the bundle leaves its prefix out
  fs.rmSync(tar, { force: true });
  return x.status === 0 && fs.existsSync(path.join(out, 'overlay', 'install.mjs')) ? out : null;
}
