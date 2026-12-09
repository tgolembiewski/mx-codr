// live.153: every test run gets one temp folder of its own, and leaves nothing behind in the temp folder.
//
// The tests make throwaway apps, copies, browser profiles and fake homes with fs.mkdtempSync(os.tmpdir()), and most
// never removed them: by 2026-11-29 the Mac's temp folder held 145,000 of them, 36 GB (mxcodr-mpu, -tr, -inc, -brain,
// -dump, mxkit-live, newapp-test, playwright profiles, ...). Rather than a cleanup in each of the hundreds of tests,
// the run points TMPDIR, TMP and TEMP (what os.tmpdir() and .NET's Path.GetTempPath read) at one folder, mxtr-XXXXXX
// in the real temp folder, and removes it when the process that made it ends. Everything the tests make, and
// everything they start (mxcli, Playwright, the host's checks), lands inside it. The name is short on purpose: mx
// create-project refuses an app folder past about 85 characters (PathTooLongException, measured on the Mac's 49
// character temp folder), and every character here is one more in each test app's path.
//
// A process that already runs inside a run's folder (MXCODR_TESTS_TEMP_ROOT set, e.g. a test file under
// tools/run-node-tests.mjs or a node --test child) makes none of its own: the run's owner removes the lot. A folder whose
// owner was killed (Ctrl+C, a crash) is removed by the next run: the owner's pid is in the folder's .mxtr-owner, and
// a pid that is gone leaves its folder to be swept.
//
// tools/test-temp.mjs in the extension repository holds the same code (translator/test/leftovers.test.mjs compares them).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const TEMP_ROOT_ENV = 'MXCODR_TESTS_TEMP_ROOT';
export const PREFIX = 'mxtr-';
const OWNED = /^mxtr-[A-Za-z0-9]{6}$/;
const OWNER = '.mxtr-owner';
const ownerOf = dir => { try { return Number(fs.readFileSync(path.join(dir, OWNER), 'utf8')) || null; } catch { return null; } };

const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

/** Removes `dir` only when it is one of these folders: directly in `base`, named by the pattern, a real folder (a link
 * of that name is left alone). */
export function removeRoot(dir, base = path.dirname(dir)) {
  if (path.dirname(path.resolve(dir)) !== path.resolve(base) || !OWNED.test(path.basename(dir))) return false;
  let st;
  try { st = fs.lstatSync(dir); } catch { return false; }
  if (!st.isDirectory() || st.isSymbolicLink()) return false;
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); return true; } catch { return false; }
}

/** The run folders in `base` whose owner is gone; removes them, returns their names. */
export function sweepStale(base = os.tmpdir(), { isAlive = alive, self = process.pid } = {}) {
  const gone = [];
  let names = [];
  try { names = fs.readdirSync(base); } catch { return gone; }
  for (const name of names) {
    if (!OWNED.test(name)) continue;
    const dir = path.join(base, name), pid = ownerOf(dir);
    // no owner file: a run that died while making its folder, or not ours; left for an hour
    if (pid == null) { try { if (Date.now() - fs.lstatSync(dir).mtimeMs < 3600_000) continue; } catch { continue; } }
    else if (pid === self || isAlive(pid)) continue;
    if (removeRoot(dir, base)) gone.push(name);
  }
  return gone;
}

/** Points this process's temp folder (and what it starts) at a run folder of its own, removed at exit; inside a run's
 * folder already, keeps that one. Returns the folder. */
export function useTempRoot(env = process.env) {
  if (env[TEMP_ROOT_ENV] && fs.existsSync(env[TEMP_ROOT_ENV])) return env[TEMP_ROOT_ENV];
  const base = os.tmpdir();
  sweepStale(base);
  const root = fs.mkdtempSync(path.join(base, PREFIX));
  fs.writeFileSync(path.join(root, OWNER), String(process.pid));
  env[TEMP_ROOT_ENV] = root;
  env.TMPDIR = env.TMP = env.TEMP = root;
  process.on('exit', () => removeRoot(root, base));
  return root;
}

// every bundle test file imports this first (temp-root.test.mjs checks it)
useTempRoot();
