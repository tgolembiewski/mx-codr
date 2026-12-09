// The "Own model" switch (lib/ownmodel.mjs, 2026-12-08): for a model whose weights know MDL syntax. Off (the default)
// writes byte for byte what the bundle wrote before the switch existed (BEFORE_COMMIT, read from git); on, the rule
// texts have no syntax look-up before writing and carry the own-model section, and the skill gate's deny message no
// longer sends the model to `./mxcli syntax` (which skills it asks for does not change).
import './temp-root.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ruleText, mdcText, checkRule, SKILLS_DIR, readTemplate } from '../overlay/lib/rules.mjs';
import { writeRules } from '../overlay/install.mjs';
import { ruleForOwnModel, ownModelSection, SYNTAX_STEP } from '../overlay/lib/ownmodel.mjs';
import { decide, codexDecide, denyMessage, codexDenyMessage, GATED } from '../overlay/lib/skill-gate.mjs';

delete process.env.CLAUDE_PROJECT_DIR;
// what "off" must still write: the last commit before the switch (74050f71), moved to live.183's commit, whose rule
// and skill text changed on purpose, then to live.185's (the live rule's exec bullet: the dry run on a copy)
// and live.186's (the live rule's one tests affected run for a new spec file)
// and live.187's (SEC004-SEC008 in the live rule's lint bullet)
const BEFORE_COMMIT = 'ff1f9461';
const BUNDLE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The bundle at BEFORE_COMMIT in a scratch folder, or null (a mirror with other commit ids: the test skips). */
function before() {
  const top = spawnSync('git', ['-C', BUNDLE, 'rev-parse', '--show-prefix'], { encoding: 'utf8' });
  if (top.status !== 0) return null;
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'mxcodr-own-before-')));
  const tar = path.join(dir, 'b.tar');
  if (spawnSync('git', ['-C', BUNDLE, 'archive', '-o', tar, BEFORE_COMMIT, '--', `:(top)${top.stdout.trim()}`]).status !== 0) return null;
  const out = path.join(dir, 'mxcodr');
  fs.mkdirSync(out);
  return spawnSync('tar', ['-xf', tar, '-C', out]).status === 0 ? out : null;
}
const OLD = before();
const tmp = () => { const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'mxcodr-own-'))); fs.writeFileSync(path.join(d, 'App.mpr'), 'mpr'); return d; };
const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p, out) : out.push(p); } return out; };
const files = d => Object.fromEntries(walk(d).map(f => [path.relative(d, f), fs.readFileSync(f, 'utf8')]));
const AGENT_SETS = [['claude'], ['claude', 'pi'], ['claude', 'codex'], ['cursor'], ['opencode'], ['claude', 'cursor', 'codex', 'opencode', 'pi']];
const OFF_SETS = [[], ['film-tests'], ['app-security', 'durable-tests']];
// what mxcli writes into AGENTS.md (its section, kept by writeRules): the "before any skill" row the switch overrides
const MXCLI_AGENTS = '<!-- mxcli:begin -->\n| How to write any MDL — **before any skill** | `./mxcli syntax` → `./mxcli syntax <topic> [sub]` |\n<!-- mxcli:end -->\n';

test('own model off: ruleText, the .mdc text and every file writeRules writes are byte for byte what they were before the switch', { skip: !OLD && 'the commit before the switch is not in this repository' }, async () => {
  const oldRules = await import(pathToFileURL(path.join(OLD, 'overlay', 'lib', 'rules.mjs')).href);
  const oldInstall = await import(pathToFileURL(path.join(OLD, 'overlay', 'install.mjs')).href);
  for (const live of [false, true]) for (const coverage of [false, true]) for (const skillsOff of OFF_SETS) {
    for (const dir of Object.values(SKILLS_DIR)) {
      const want = oldRules.ruleText(dir, undefined, { coverage, live, skillsOff });
      assert.equal(ruleText(dir, undefined, { coverage, live, skillsOff }), want, `ruleText ${dir} live=${live} coverage=${coverage} off=${skillsOff}`);
      assert.equal(ruleText(dir, undefined, { coverage, live, skillsOff, ownModel: false }), want);
    }
    assert.equal(mdcText(undefined, { coverage, live, skillsOff, ownModel: false }), oldRules.mdcText(undefined, { coverage, live, skillsOff }));
    for (const agents of AGENT_SETS) {
      const a = tmp(), b = tmp();
      for (const d of [a, b]) fs.writeFileSync(path.join(d, 'AGENTS.md'), MXCLI_AGENTS);
      oldInstall.writeRules(a, agents, { coverage, live, skillsOff });
      writeRules(b, agents, { coverage, live, skillsOff, ownModel: false });
      assert.deepEqual(files(b), files(a), `writeRules ${agents} live=${live} coverage=${coverage} off=${skillsOff}`);
    }
  }
});

test('own model off: the skill gate denies with the same words as before the switch, also with an installed.json that does not say ownModel', { skip: !OLD && 'the commit before the switch is not in this repository' }, async () => {
  const oldGate = await import(pathToFileURL(path.join(OLD, 'overlay', 'lib', 'skill-gate.mjs')).href);
  const d = tmp();
  for (const s of Object.keys(GATED)) { fs.mkdirSync(path.join(d, '.claude', 'skills', s), { recursive: true }); fs.writeFileSync(path.join(d, '.claude', 'skills', s, 'SKILL.md'), `# ${s}\n`); }
  fs.writeFileSync(path.join(d, 'f.mdl'), 'CREATE MODULE "Fleet";\n');
  fs.mkdirSync(path.join(d, '.mxcodr'));
  for (const inst of [null, { mode: 'live' }, { mode: 'live', ownModel: false }, '{not json']) {
    if (inst === null) fs.rmSync(path.join(d, '.mxcodr', 'installed.json'), { force: true });
    else fs.writeFileSync(path.join(d, '.mxcodr', 'installed.json'), typeof inst === 'string' ? inst : JSON.stringify(inst));
    const call = { session_id: 's1', cwd: d, tool_name: 'Bash', tool_input: { command: './mxcodr-live exec f.mdl' } };
    assert.equal(decide(call), oldGate.decide(call));
    assert.match(decide(call), /These project skills come before `\.\/mxcli syntax` and before mxcli's own skills/);
    assert.equal(codexDecide(call), oldGate.codexDecide(call));
  }
  assert.equal(denyMessage(['app-security'], d, 'Bash'), oldGate.denyMessage(['app-security'], d, 'Bash'));
  assert.equal(codexDenyMessage(['durable-tests'], d, 'apply_patch'), oldGate.codexDenyMessage(['durable-tests'], d, 'apply_patch'));
});

test('own model on: no syntax look-up before writing, the own-model section with the override, the format check passes', () => {
  for (const live of [false, true]) for (const coverage of [false, true]) for (const skillsOff of OFF_SETS) for (const dir of Object.values(SKILLS_DIR)) {
    const t = ruleText(dir, undefined, { coverage, live, skillsOff, ownModel: true });
    assert.deepEqual(checkRule(t), [], `${dir} live=${live}`);
    assert.doesNotMatch(t, /before `\.\/mxcli syntax`/, 'no syntax step before the plan or the skills');
    assert.match(t, /^Before you write the plan and before you write MDL, read the project skill for each part you will touch,$/m);
    assert.match(t, /\n# MDL syntax: write it from what you know \(own model\)\n/);
    assert.match(t, /This app runs with an own model that knows MDL syntax\. Write MDL directly, then run `/);
    assert.ok(t.includes(live ? 'run `./mxcodr-live check <file>` on it.' : 'run `./mxcli check <file> -p <app>.mpr --references` on it.'), `the check of the mode (live=${live})`);
    assert.match(t, /Use `\.\/mxcli syntax <topic>` only after that check failed, or for a construct you have not used yet\./);
    assert.match(t, /Do not read mxcli's own skills .* to recall syntax\./);
    assert.match(t, /This section wins over the "How to write any MDL — \*\*before any skill\*\*" row in CLAUDE\.md and AGENTS\.md/);
    assert.match(t, /The project skills, the skill gate and every check stay as they are\./);
    // the project skills and the rest stay: the text is the off text with the two edits
    const off = ruleText(dir, undefined, { coverage, live, skillsOff });
    assert.ok(t.startsWith(off.slice(0, off.indexOf('# Keep your checks')).replace(SYNTAX_STEP, 'Before you write the plan and before you write MDL, read')), 'the skills section as it was, but the syntax step');
    assert.ok(t.endsWith('stay as they are.\n\n' + readTemplate('brain.md')), 'the brain rule closes it, as before');
  }
  // every skill switched off: the skills section goes, the own-model section stays
  const none = ruleText('.claude/skills', undefined, { live: true, skillsOff: Object.keys(GATED).concat('requirements-interview'), ownModel: true });
  assert.deepEqual(checkRule(none), []);
  assert.match(none, /# MDL syntax: write it from what you know/);
  assert.equal(ruleForOwnModel('x\n', { ownModel: false }), 'x\n');
  assert.ok(ownModelSection({ live: true }).endsWith('stay as they are.\n'));
});

test('own model on in writeRules: Claude Code, Cursor and the AGENTS.md block of Codex and Pi; mxcli\'s section of AGENTS.md untouched; off again restores the text', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'AGENTS.md'), MXCLI_AGENTS);
  const agents = ['claude', 'cursor', 'pi'];
  writeRules(d, agents, { live: true });
  const offFiles = files(d);
  writeRules(d, agents, { live: true, ownModel: true });
  for (const f of ['.claude/rules/mxcodr.md', '.cursor/rules/mxcodr.mdc', 'AGENTS.md']) {
    const t = fs.readFileSync(path.join(d, f), 'utf8');
    assert.match(t, /# MDL syntax: write it from what you know \(own model\)/, f);
    assert.doesNotMatch(t, /before `\.\/mxcli syntax`, read/, f);
  }
  const agentsMd = fs.readFileSync(path.join(d, 'AGENTS.md'), 'utf8');
  assert.ok(agentsMd.startsWith(MXCLI_AGENTS), "mxcli's section stays as mxcli wrote it");
  assert.ok(agentsMd.indexOf('# MDL syntax: write it') > agentsMd.indexOf('<!-- mxcodr:start -->') && agentsMd.indexOf('# MDL syntax: write it') < agentsMd.indexOf('<!-- mxcodr:end -->'), 'the override is inside our block');
  assert.equal(fs.readFileSync(path.join(d, '.claude/rules/mxcodr-live.md'), 'utf8'), offFiles['.claude/rules/mxcodr-live.md'], 'the live rule has no syntax step: unchanged');
  writeRules(d, agents, { live: true, ownModel: false });
  assert.deepEqual(files(d), offFiles, 'off again: byte for byte the off files');
});

test('own model on: the skill gate still asks for the same skills; its deny message no longer sends the model to ./mxcli syntax first', () => {
  const d = tmp();
  for (const s of Object.keys(GATED)) { fs.mkdirSync(path.join(d, '.claude', 'skills', s), { recursive: true }); fs.writeFileSync(path.join(d, '.claude', 'skills', s, 'SKILL.md'), `# ${s}\n`); }
  fs.writeFileSync(path.join(d, 'f.mdl'), 'CREATE MODULE "Fleet";\n');
  const call = { session_id: 's1', cwd: d, tool_name: 'Bash', tool_input: { command: './mxcodr-live exec f.mdl' } };
  const offWhy = decide(call), offCodex = codexDecide(call);
  fs.mkdirSync(path.join(d, '.mxcodr'), { recursive: true });
  fs.writeFileSync(path.join(d, '.mxcodr', 'installed.json'), JSON.stringify({ mode: 'live', ownModel: true }));
  const why = decide(call), codexWhy = codexDecide(call);
  for (const [on, off] of [[why, offWhy], [codexWhy, offCodex]]) {
    assert.ok(on, 'still refused: the project skills are not read');
    assert.doesNotMatch(on, /\.\/mxcli syntax/);
    assert.match(on, /These project skills come before mxcli's own skills in \.ai-context\/skills\/\.$/);
    assert.equal(on.replace(/\nThese project skills[^\n]*$/, ''), off.replace(/\nThese project skills[^\n]*$/, ''), 'the same skills and files named');
  }
  assert.doesNotMatch(denyMessage(['app-security'], d, 'Bash', { ownModel: true }), /mxcli syntax/);
  assert.doesNotMatch(codexDenyMessage(['app-security'], d, 'Bash', true, { ownModel: true }), /mxcli syntax/);
});
