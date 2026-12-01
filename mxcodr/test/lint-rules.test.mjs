// mx-codr's own lint rules (overlay/lint-rules/, bundle 2026.11.28.1): what the bundle ships, what the installer
// writes, and MXC001 run by the pinned mxcli on a blank app that MxBuild 11.12.1's `mx create-project` makes (skipped
// without the pinned mxcli on PATH or without that MxBuild in ~/.mxcli/mxbuild; `mxcli new` is not used: its later
// steps download and build, and hung for minutes on this machine, measured 2026-11-28).
import './temp-root.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PIN } from '../overlay/lib/mx.mjs';
import { copyLintRules, LINT_RULES_DIR } from '../overlay/install.mjs';

const SRC = fileURLToPath(new URL('../overlay/lint-rules/', import.meta.url));
const FIXTURE = fileURLToPath(new URL('./fixtures/decision-captions.mdl', import.meta.url));
const RULE = 'mxcodr_decision_caption_polarity.star';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'l-'));
const meta = (text, k) => new RegExp(`^${k}\\s*=\\s*"([^"]*)"`, 'm').exec(text)?.[1];

test('the bundle ships its lint rules as mxcodr_*.star, each with its own MXC id, a warning, and an explanation header', () => {
  const files = fs.readdirSync(SRC).sort();
  assert.deepEqual(files, [RULE]);
  const ids = new Set();
  for (const f of files) {
    const text = fs.readFileSync(path.join(SRC, f), 'utf8');
    const id = meta(text, 'RULE_ID');
    assert.match(id, /^MXC\d{3}$/, f);
    assert.ok(!ids.has(id), `${id} twice`); ids.add(id);
    assert.equal(meta(text, 'SEVERITY'), 'warning', f);
    assert.ok(meta(text, 'DESCRIPTION').length > 30, f);
    // the Quality tab's explanation is the leading comment block; its title line names the id
    assert.match(text.split('\n')[0], new RegExp(`^# ${id}: `), f);
    assert.match(text, /^def check\(\):/m, f);
  }
  assert.equal(meta(fs.readFileSync(path.join(SRC, RULE), 'utf8'), 'RULE_ID'), 'MXC001');
});

test('copyLintRules writes ours into .claude/lint-rules/, removes an mxcodr_*.star no longer shipped, keeps mxcli\'s and the person\'s', () => {
  const app = tmp();
  const dir = path.join(app, LINT_RULES_DIR);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'conv001_boolean_naming.star'), 'mxcli\'s');
  fs.writeFileSync(path.join(dir, 'team_rule.star'), 'the person\'s');
  fs.writeFileSync(path.join(dir, 'mxcodr_retired.star'), 'an earlier bundle\'s');
  const target = path.join(app, 'elsewhere.star');
  fs.writeFileSync(target, 'not to be written through');
  fs.symlinkSync(target, path.join(dir, RULE));
  assert.deepEqual(copyLintRules(app), [`${LINT_RULES_DIR}/${RULE}`]);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['conv001_boolean_naming.star', RULE, 'team_rule.star']);
  assert.equal(fs.readFileSync(path.join(dir, RULE), 'utf8'), fs.readFileSync(path.join(SRC, RULE), 'utf8'));
  assert.ok(!fs.lstatSync(path.join(dir, RULE)).isSymbolicLink());
  assert.equal(fs.readFileSync(target, 'utf8'), 'not to be written through');
  assert.equal(fs.readFileSync(path.join(dir, 'team_rule.star'), 'utf8'), 'the person\'s');
  // an app with no folder yet gets one
  const fresh = tmp();
  copyLintRules(fresh);
  assert.ok(fs.existsSync(path.join(fresh, LINT_RULES_DIR, RULE)));
});

const mxcli = (process.env.PATH || '').split(path.delimiter).map(d => path.join(d, 'mxcli'))
  .find(c => { const r = spawnSync(c, ['--version'], { encoding: 'utf8', timeout: 20000 }); return r.status === 0 && r.stdout.includes(`v${PIN}`); });
const MX = '11.12.1';
const mx = path.join(os.homedir(), '.mxcli', 'mxbuild', MX, 'modeler', process.platform === 'win32' ? 'mx.exe' : 'mx');
const skip = !mxcli ? `no mxcli ${PIN} on PATH` : !fs.existsSync(mx) ? `no MxBuild ${MX} in ~/.mxcli/mxbuild` : false;

test(`MXC001 on a blank app with mxcli ${PIN}: the contradicting decisions and only those, in lint and in report`, { skip, timeout: 300000 }, () => {
  const root = tmp();
  const app = path.join(root, 'app');
  const env = { ...process.env, MXCLI_QUIET: '1' };
  const run = (args, cwd = app, bin = mxcli) => spawnSync(bin, args, { cwd, encoding: 'utf8', timeout: 240000, env });
  const made = run(['create-project', '--app-name', 'Shop', '--output-dir', app], root, mx);
  assert.equal(made.status, 0, made.stderr || made.stdout);
  const ex = run(['exec', FIXTURE, '-p', 'Shop.mpr']);
  assert.equal(ex.status, 0, ex.stderr || ex.stdout);
  copyLintRules(app);
  const lint = run(['lint', '-p', 'Shop.mpr', '-r', 'MXC001', '--format', 'json']);
  const parsed = JSON.parse(lint.stdout);
  const found = (Array.isArray(parsed) ? parsed : parsed.violations).filter(v => v.ruleId === 'MXC001');
  const caption = v => /^Decision "([^"]+)"/.exec(v.message)[1];
  assert.deepEqual(found.map(v => `${v.document}: ${caption(v)}`).sort(), [
    'ACT_CheckAccessRole: Role NoAccessAssigned exists?',
    'ACT_CheckRole: Role Guest exists?',
    'NAV_CheckCustomer: Customer exists?',
    'SUB_CheckNames: Name present?',
    'SUB_Flagged: Customer doesn\'t exist?',
    'SUB_Flagged: Customer missing?',
    'SUB_Flagged: Customer name set?',
    'SUB_Flagged: Kunde vorhanden?',
  ]);
  for (const v of found) assert.equal(v.severity, 'warning');
  const owner = found.find(v => v.document === 'ACT_CheckRole');
  assert.equal(owner.message, 'Decision "Role Guest exists?" in microflow Shop.ACT_CheckRole tests "$UserRole_Guest = empty": true means it does not exist. Caption it "No role Guest?" (or, only if the person asks, swap the expression to != empty and the branches).');
  assert.equal(owner.suggestion, 'Change only this decision\'s caption, to "No role Guest?" (or "Role Guest missing?"), so that true answers yes. Keep its expression and its true and false branches as they are (also in a flow drawn in Studio Pro); swap them only if the person asks.');
  const byCaption = c => found.find(v => caption(v) === c);
  assert.match(byCaption('Role NoAccessAssigned exists?').message, /Caption it "No role NoAccessAssigned\?"/);
  assert.match(byCaption('Customer missing?').message, /true means it exists\. Caption it "Customer exists\?" \(or, only if the person asks, swap the expression to = empty/);
  assert.match(byCaption('Customer name set?').message, /true means it is empty\. Caption it "No customer name\?"/);
  assert.match(byCaption('Customer exists?').message, / in nanoflow Shop\.NAV_CheckCustomer /);
  // another language: the advice in words, no English caption put in its place
  assert.match(byCaption('Kunde vorhanden?').suggestion, /^Change only this decision's caption, to ask whether it is missing \(in the caption's own language\)/);
  // the Quality tab reads report, not lint: the same finding with its suggestion
  const rep = JSON.parse(run(['report', '-p', 'Shop.mpr', '--format', 'json', '--no-mx-check']).stdout);
  const inReport = rep.violations.filter(v => v.ruleId === 'MXC001');
  assert.equal(inReport.length, found.length);
  assert.equal(inReport.find(v => v.document === 'ACT_CheckRole').suggestion, owner.suggestion);
});
