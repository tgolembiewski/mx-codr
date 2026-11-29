import './temp-root.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readTemplate, ruleText, mdcText, parseRule, bodyLines, checkRule, SKILLS_DIR, DONE_SENTENCE, withCoverageDone, BRAIN_RULE } from '../overlay/lib/rules.mjs';
import { skillsFor } from '../overlay/lib/skills.mjs';
import { SKILLS_HEADING } from '../overlay/lib/skilloff.mjs';

const read = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const rule = readTemplate('mxcodr.md');
// every shape of the rule text ends on the brain rule (templates/brain.md, test/brain.test.mjs): 39 + 1 + its lines (38 before native-mobile, 2026.11.25.1)
const brain = readTemplate(BRAIN_RULE);
const installed = rule + '\n' + brain;
const LINES = installed.split('\n').length - 1, BODY = 33 + bodyLines(brain);

test('the template opens with the project-skills section (bundle 2026.11.18.2), then sk2\'s keep-tests rule byte for byte (the measured file); 39 lines', () => {
  assert.equal(read('../overlay/templates/keep-tests.md'), read('./fixtures/keep-tests.md'));
  assert.ok(rule.startsWith(SKILLS_HEADING));
  assert.ok(rule.startsWith(read('./fixtures/keep-tests.md'), rule.indexOf('\n# ') + 1), 'keep-tests follows the skills section');
  assert.equal(rule.split('\n').length - 1, 39);
});

test('.claude/rules/mxcodr.md: first byte #, no line equals ---, no frontmatter, a 33-line body plus the brain rule', () => {
  const t = ruleText(SKILLS_DIR.claude);
  assert.equal(t, installed, 'Claude Code gets the template unchanged, then the brain rule');
  assert.equal(t[0], '#');
  assert.equal(t.split('\n').filter(l => l === '---').length, 0);
  const p = parseRule(t);
  assert.equal(p.frontmatter, null);
  assert.equal(bodyLines(p.body), BODY);
  assert.deepEqual(checkRule(t), []);
});

test('.cursor/rules/mxcodr.mdc: frontmatter [description, alwaysApply], the same 33-line body, the Cursor skills folder', () => {
  const t = mdcText();
  const p = parseRule(t);
  assert.deepEqual(p.frontmatter, ['description', 'alwaysApply']);
  assert.equal(bodyLines(p.body), BODY);
  assert.match(p.body, /in `\.cursor\/skills\/`, each whole[\s\S]*\n- `durable-tests`: /);
  assert.doesNotMatch(p.body, /\.claude\/skills|beside mxcli/);
  assert.deepEqual(checkRule(t, { mdc: true }), []);
});

test('the AGENTS.md text: .agents/skills without the parenthetical; opencode keeps it', () => {
  assert.match(ruleText(SKILLS_DIR.codex), /in `\.agents\/skills\/`, each whole/);
  assert.match(ruleText(SKILLS_DIR.opencode), /`\.opencode\/skills\/` \(beside mxcli's\)/);
});

test('bundle 2026.11.18.6: every shape says one skill per read or command, Codex\'s two output limits, line ranges after a cut, and the gate in Codex', () => {
  // CarFleetCodexSol (2026-11-18): three skills in one exec cell with Promise.allSettled, the cell's output cut at 10,000 tokens
  for (const [what, t] of [['Claude Code', ruleText(SKILLS_DIR.claude)], ['AGENTS.md', ruleText(SKILLS_DIR.codex)], ['Cursor', mdcText()], ['live', ruleText(SKILLS_DIR.codex, undefined, { live: true })]]) {
    assert.match(t, /each whole and each in its own read or command: never several files in one call\n\(no combined `cat`, no `Promise\.all`, no loop\)/, what);
    assert.ok(t.includes('Codex: one `exec_command` per file with `max_output_tokens: 30000`, and an `exec` script starts with `// @exec: {"max_output_tokens": 30000}`.'), what);
    assert.ok(t.includes('If an output says it was truncated, read the rest by line ranges before you build.'), what);
    assert.match(t, /In Claude Code, and in Codex in Studio Pro's mx-codr pane, a skill gate holds you to this list/, what);
  }
});

test('sk1\'s shape (the text wrapped in --- lines) parses to an empty body and fails the check', () => {
  const sk1 = `---\n${rule}---\n`;
  const p = parseRule(sk1);
  assert.equal(p.body.length, 0);
  assert.ok(checkRule(sk1).length > 0);
  assert.ok(checkRule('---\nname: x\n---\n' + rule).length > 0, 'a file that starts with --- fails');
});

test('the coverage variant: as many lines, the same body length, the same text except the done sentence; no option is the template', () => {
  const plain = ruleText(SKILLS_DIR.claude), cov = ruleText(SKILLS_DIR.claude, undefined, { coverage: true });
  assert.equal(ruleText(SKILLS_DIR.claude, undefined, { coverage: false }), installed);
  assert.equal(cov.split('\n').length - 1, LINES);
  assert.equal(bodyLines(parseRule(cov).body), BODY);
  assert.deepEqual(checkRule(cov), []);
  assert.equal((rule.match(new RegExp(DONE_SENTENCE.source, 'g')) || []).length, 1, 'the template has the done sentence once');
  const done = readTemplate('coverage-done.md').trimEnd();
  assert.equal(done, '**You are done only\nwhen** `node tests/coverage.mjs` shows `0 missing` (every numbered requirement in `docs/brain/plan/`\n'
    + 'cited by a test title as `[R12]`; record them first, skill `requirements-interview`) and\n`npx playwright test --shuffle` in `tests/` is green with `sessions left: 0`.');
  assert.equal(done.split('\n').length, rule.match(DONE_SENTENCE)[0].split('\n').length, 'as many lines as the sentence it replaces');
  // outside the sentence the two are the same, line for line
  assert.equal(cov.replace(done, '<done>'), plain.replace(DONE_SENTENCE, '<done>'));
  assert.notEqual(cov, plain);
  for (const t of [mdcText(undefined, { coverage: true }), ruleText(SKILLS_DIR.codex, undefined, { coverage: true })]) {
    assert.ok(t.includes(done));
    assert.equal(bodyLines(parseRule(t).body), BODY);
  }
  assert.throws(() => withCoverageDone('# no such sentence\n'), /no longer has the sentence/);
});

test('the coverage variant names only skills a coverage install installs', () => {
  const cov = ruleText(SKILLS_DIR.claude, undefined, { coverage: true });
  for (const m of cov.matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)) assert.ok(skillsFor({ coverage: true }).includes(m[1]), m[1]);
  assert.match(cov, /`requirements-interview`/);
});
