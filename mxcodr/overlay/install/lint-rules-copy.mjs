// The installer (overlay/install.mjs), section 5d: mx-codr's own lint rules, beside mxcli's.
import fs from 'node:fs';
import path from 'node:path';
import { OVERLAY } from './common.mjs';

// ---- 5d. our lint rules, beside mxcli's ---------------------------------------------------------------

// bundle 2026.11.28.1: Starlark rules mxcli lint (and mxcli report, which the Studio Pro extension's Quality tab reads)
// runs beside its own, from the folder it walks up to from the .mpr. Ours are named mxcodr_*.star: mxcli init
// --sync-skills and --all-tools leave a file of another name alone (measured with mxcli 0.34.0,
// test/init-survival.test.mjs), and no mxcli rule is named so. Written on every install and reinstall, for every agent
// (the folder is mxcli's, not an agent's); an mxcodr_*.star this bundle does not ship is removed, so a rule renamed or
// dropped in a later bundle leaves nothing behind. Every other file in the folder is mxcli's or the person's, untouched.
export const LINT_RULES_DIR = '.claude/lint-rules';
export const OUR_LINT_RULE = /^mxcodr_.*\.star$/;

export function copyLintRules(app, src = path.join(OVERLAY, 'lint-rules')) {
  const to = path.join(app, LINT_RULES_DIR);
  const ours = fs.readdirSync(src).filter(n => OUR_LINT_RULE.test(n)).sort();
  let st = null; try { st = fs.lstatSync(to); } catch { /* absent */ }
  if (st && !st.isDirectory()) fs.rmSync(to, { force: true }); // a link or a file there is replaced, never followed
  fs.mkdirSync(to, { recursive: true });
  for (const n of fs.readdirSync(to)) if (OUR_LINT_RULE.test(n) && !ours.includes(n)) fs.rmSync(path.join(to, n), { force: true });
  for (const n of ours) {
    const f = path.join(to, n);
    fs.rmSync(f, { force: true }); // a link or a read-only copy is replaced, not written through
    fs.copyFileSync(path.join(src, n), f);
  }
  return ours.map(n => `${LINT_RULES_DIR}/${n}`);
}
