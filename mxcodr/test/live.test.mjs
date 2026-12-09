// Live mode (the Studio Pro extension, lib/live.mjs): the same texts with the live edits. File mode stays as it was.
// Here the rule texts and the skills; the kit, the film and the Tests tab's wiring are in live-kit.test.mjs, skills switched
// off in live-skillsoff.test.mjs, what they share in live-fixture.mjs.
import './temp-root.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { writeRules, copySkills } from '../overlay/install.mjs';
import { ruleText, checkRule, readTemplate, SKILLS_DIR } from '../overlay/lib/rules.mjs';
import { SKILL_EDITS, RULE_EDITS, LIVE_RULE_FILE } from '../overlay/lib/live.mjs';
import { skillsFor } from '../overlay/lib/skills.mjs';
import { tmp, walk, FILE_MODE } from './live-fixture.mjs';

for (const coverage of [false, true]) {
  test(`live rule file (coverage ${coverage}): every edit applied, format check passes, no file-mode run left`, () => {
    const t = ruleText(SKILLS_DIR.claude, readTemplate('mxcodr.md'), { coverage, live: true });
    assert.deepEqual(checkRule(t), []);
    assert.match(t, /`\.\/mxcodr-live app stop`/);
    assert.match(t, /`unknown` only when `\.\/mxcodr-live oql` cannot read Studio Pro's run/);
    for (const re of FILE_MODE) assert.doesNotMatch(t, re);
    // same line count as the file-mode text: the edits change words, not the shape
    assert.equal(t.split('\n').length, ruleText(SKILLS_DIR.claude, readTemplate('mxcodr.md'), { coverage }).split('\n').length);
  });

  test(`live skills (coverage ${coverage}): every edit applies and no file-mode command is left in them`, () => {
    const d = tmp();
    copySkills(d, ['claude'], undefined, { coverage, live: true });
    const root = path.join(d, '.claude/skills');
    for (const [rel, edits] of Object.entries(SKILL_EDITS)) {
      if (!skillsFor({ coverage }).includes(rel.split('/')[0])) continue;
      const text = fs.readFileSync(path.join(root, rel), 'utf8');
      for (const [from, to] of edits) { assert.ok(!text.includes(from), `${rel} still has ${from.slice(0, 50)}`); assert.ok(text.includes(to), `${rel} lacks ${to.slice(0, 50)}`); }
    }
    for (const f of walk(root)) for (const re of FILE_MODE) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), re, `${path.relative(root, f)} ${re}`);
  });
}

test('live skills: the agent installs a Marketplace module itself and asks before MyFirstModule goes', () => {
  const d = tmp();
  copySkills(d, ['claude'], undefined, { live: true });
  const fi = fs.readFileSync(path.join(d, '.claude/skills/files-and-images/SKILL.md'), 'utf8');
  assert.match(fi, /`\.\/mxcodr-live marketplace install 235351`|\.\/mxcodr-live marketplace install 235351 /);
  assert.match(fi, /Install it yourself, now/);
  assert.doesNotMatch(fi, /ask the person to add\n?\s*\*\*File Uploader\*\* \(publisher Mendix\) from Studio Pro's Marketplace, wait until they say it is in, then\ngo on \(/, 'asking the person is the fallback only');
  for (const l of fi.split('\n').filter(l => /auth login/.test(l))) assert.match(l, /run `\.\/mxcli auth login` themselves/, l);
  const ms = fs.readFileSync(path.join(d, '.claude/skills/module-structure/SKILL.md'), 'utf8');
  assert.match(ms, /## MyFirstModule: ask the person before it goes/);
  assert.match(ms, /never drop or rename `MyFirstModule` without asking them, and never in the turn you ask/);
  // 2026-12-04: the steps (what to ask, the drop, the rename) moved to the skill's reference/my-first-module.md;
  // the rule stays in SKILL.md
  assert.match(ms, /`reference\/my-first-module\.md`/);
  const mf = fs.readFileSync(path.join(d, '.claude/skills/module-structure/reference/my-first-module.md'), 'utf8');
  assert.match(mf, /## MyFirstModule: ask the person before it goes/);
  assert.match(mf, /never drop or rename `MyFirstModule` without asking them, and never in the turn you ask/);
  assert.match(mf, /may I remove it\? Its home page will move to <Module>\.<Page>/);
  assert.match(mf, /never drop it\. Look at what it holds/);
  assert.match(mf, /Never\n\s*`rename module` through `\.\/mxcodr-live exec`/);
  assert.doesNotMatch(ms + mf, /MyFirstModule goes once the app has its own module|`MyFirstModule` is gone,/);
  const plain = tmp();
  copySkills(plain, ['claude']);
  assert.match(fs.readFileSync(path.join(plain, '.claude/skills/module-structure/SKILL.md'), 'utf8'), /## MyFirstModule goes once the app has its own module/);
});

test('live writeRules: mxcodr.md (live edits) and mxcodr-live.md; file mode writes no live file', () => {
  const d = tmp();
  writeRules(d, ['claude'], { live: true });
  assert.match(fs.readFileSync(path.join(d, '.claude/rules/mxcodr.md'), 'utf8'), /mxcodr-live app stop/);
  const lr = fs.readFileSync(path.join(d, LIVE_RULE_FILE), 'utf8');
  assert.equal(lr, readTemplate('live.md'));
  assert.equal(lr[0], '#');
  assert.ok(!lr.split('\n').some(l => l.trim() === '---'));
  for (const must of ['./mxcodr-live marketplace install', 'publishers Mendix or Mendix Labs, plus those the person added under Rules > Allowed Marketplace\n  publishers', '`MyFirstModule` is the person', './mxcodr-live exec', './mxcodr-live app run', './mxcodr-live test', 'APP_URL', 'Never run `mxcli init`', 'Only the person commits', 'commit in Studio Pro: Version\nControl > Commit', 'Upload to Version Control Server', 'Run only read-only git', 'Every other git command is the person\'s']) assert.ok(lr.includes(must), must);
  assert.doesNotMatch(lr, /Close App and open the app again/, 'live.26: the reopen was only for our own git init');
  // live.36: the look is the person's (the Look tab); theme classes and variables, never hard-coded colours
  assert.match(lr, /## The app's look[\s\S]*\.\/mxcodr-live look[\s\S]*never hard-coded colours/);
  // 2026.11.15.3 (owner decision, warn only): Atlas first, own SCSS from theme variables; one sentence, the details in
  // spacing-and-layout's reference/own-styles.md, the list from ./mxcodr-live styles
  const look = lr.slice(lr.indexOf("## The app's look"), lr.indexOf('\n## ', lr.indexOf("## The app's look") + 3));
  assert.match(look, /Style with what Atlas gives\nfirst \(classes, design properties\); own SCSS only where that is not enough, with colours, corners, fonts, spacing\nand shadows from theme variables/);
  assert.match(look, /`spacing-and-layout`, `reference\/own-styles\.md`; `\.\/mxcodr-live styles` lists them\)\./);
  assert.equal((look.match(/Style with/g) || []).length, 1, 'one sentence about styling');
  assert.ok(look.split('\n').length <= 9, 'the section stays short');
  assert.ok(fs.existsSync(new URL('../overlay/skills/spacing-and-layout/reference/own-styles.md', import.meta.url)), 'the rule points at a file the skill ships');
  // live.33: a task list for 3+ steps (the pane's step bar); the plan-first rule is its own file, switched in the pane
  assert.match(lr, /## Task list[\s\S]*three or more steps[\s\S]*TaskCreate[\s\S]*TaskUpdate[\s\S]*After an approved plan/);
  const plan = fs.readFileSync(new URL('../overlay/templates/plan-first.md', import.meta.url), 'utf8');
  assert.match(plan, /EnterPlanMode[\s\S]*ExitPlanMode[\s\S]*Small changes \(a caption, one field,\sa bug fix\) go straight ahead/);
  const f = tmp();
  writeRules(f, ['claude']);
  assert.ok(!fs.existsSync(path.join(f, LIVE_RULE_FILE)));
  assert.match(fs.readFileSync(path.join(f, '.claude/rules/mxcodr.md'), 'utf8'), /`\.\/mxcli run stop`/);
});

test('a live edit whose text is gone fails loudly', async () => {
  const { liveRuleText } = await import('../overlay/lib/live.mjs');
  assert.throws(() => liveRuleText('# x\nno such sentences\n'), /no longer has the text live mode replaces|none of the done-sentence edits/);
  assert.ok(RULE_EDITS.length >= 3);
});

test('live durable-tests: the demo users\' password is set by the agent, never asked for', () => {
  const d = tmp();
  copySkills(d, ['claude'], undefined, { live: true });
  const sk = fs.readFileSync(path.join(d, '.claude/skills/durable-tests/SKILL.md'), 'utf8');
  // 2026-12-04 (second slimming): SKILL.md keeps the never-rules and points at the steps, which are at the end of
  // reference/running-the-app.md; every assertion on the steps follows them there
  assert.match(sk, /never read or write it \(mx-codr refuses every tool call on it\)/);
  assert.match(sk, /Never ask the person for a password, never print it/);
  assert.match(sk, /How to set one with `\.\/mxcodr-live exec`: the end of\n  `reference\/running-the-app\.md`/);
  assert.doesNotMatch(sk, /write\n?\s*it to `tests\/\.env`|generate a random password|Password: '<it>'/);
  const t = fs.readFileSync(path.join(d, '.claude/skills/durable-tests/reference/running-the-app.md'), 'utf8');
  // 2026-12-04: the agent never reads or writes tests/.env; exec makes the password it lacks (never shown)
  assert.match(t, /makes a random password any policy takes and keeps it\n  there \(never shown/);
  assert.match(t, /never read or write it \(mx-codr refuses every tool call on it\)/);
  assert.doesNotMatch(t, /write\n?\s*it to `tests\/\.env`|generate a random password/);
  assert.match(t, /Demo Users Enabled: true` and a security level\n  other than `Off`/);
  assert.match(t, /create or modify demo user/);
  assert.match(t, /Never ask the person for a password, never print it/);
  assert.match(t, /\.\/mxcodr-live app restart` \(demo\n  users are written when the app starts\)/);
  // live.152: the script names the password, never holds it
  assert.match(t, /Password: '\{\{env:DEMO_PASSWORD\}\}'/);
  assert.doesNotMatch(t, /Password: '<it>'/);
  const rule = fs.readFileSync(new URL('../overlay/templates/live.md', import.meta.url), 'utf8');
  assert.match(rule, /never write one into a script: write `Password: '\{\{env:DEMO_PASSWORD\}\}'`/);
  assert.match(rule, /when that has none yet\n  it makes a random password and keeps it there for the kit \(never shown\)/);
  // 2026-12-04: APP_URL comes from ./mxcodr-live tests; the rule never sends the agent to tests/.env
  assert.match(rule, /Never read or write `tests\/\.env`/);
  assert.doesNotMatch(rule, /goes into `tests\/\.env`|a random one in\s+`tests\/\.env`/);
});

test('live rule file overrides CLAUDE.md on mx: problems and mxcheck, never a hand-built mxbuild path', () => {
  const t = fs.readFileSync(new URL('../overlay/templates/live.md', import.meta.url), 'utf8');
  assert.match(t, /This replaces what `CLAUDE\.md` says about `mx`/);
  assert.match(t, /`\.\/mxcodr-live mxcheck`/);
  assert.match(t, /never call `mx` by a\n  path under `~\/\.mxcli\/mxbuild\/` or a glob/);
});

// bundle 2026.11.20.5: mxcli init's CLAUDE.md/AGENTS.md "Finishing a change" step 3 has agents append to FINDINGS.md (a
// large app: 13.5 KB in a day, read whole before each append, read by nobody; setup git-ignores it). In live mode the
// finding goes into the answer, and the brain keeps only what its rule's three capture triggers name.
test('live rule file overrides CLAUDE.md step 3: no FINDINGS.md, the finding goes into the answer; right after the mx bullet', () => {
  const d = tmp();
  writeRules(d, ['claude', 'codex'], { live: true });
  const lr = fs.readFileSync(path.join(d, LIVE_RULE_FILE), 'utf8');
  const at = lr.indexOf('- Step 3 of `CLAUDE.md`');
  assert.ok(at > 0, 'the bullet is there');
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3));
  assert.match(b, /Step 3 of `CLAUDE\.md`'s "Finishing a change" does not apply here: never write or read `FINDINGS\.md`\./);
  assert.match(b, /Say what you\s+found and how you verified it in your answer; the project brain takes only what its rule's three triggers name\./);
  assert.ok(b.split('\n').length <= 2, `short: ${b.split('\n').length} lines`);
  assert.ok(lr.lastIndexOf('- This replaces what `CLAUDE.md` says about `mx`', at) > 0 && at < lr.indexOf('- Marketplace modules'), 'beside the other CLAUDE.md override');
  // the brain rule it points at names exactly three triggers
  assert.match(readTemplate('brain.md'), /Capture on three\ntriggers only/);
});

// bundle 2026.11.23.2 (extension live.118): exec moves overlapping entities apart itself (mxcli layout --only-overlapping
// on the modules a statement drew in); the agent never runs mxcli layout, whose full rearrange replaces hand-placed positions
test('live rule file: exec moves overlapping entities apart; never mxcli layout by hand; right after the verdict bullet; file mode says nothing', () => {
  const d = tmp();
  writeRules(d, ['claude'], { live: true });
  const lr = fs.readFileSync(path.join(d, LIVE_RULE_FILE), 'utf8');
  const at = lr.indexOf('- `exec` moves apart entities');
  assert.ok(at > 0, 'the bullet is there');
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3));
  assert.match(b, /`moved \.\.\. so they no\n  longer overlap` line\)/);
  // bundle 2026.11.27.2 (mxcli 0.34): mxcli's generate-domain-model skill, exec's reminder and lint MPR020 all name
  // `mxcli layout`; the bullet says the rule holds against them and what to do instead
  assert.match(b, /Never run `mxcli layout` yourself, also when a skill or MPR020 names it: it rearranges\n  entities placed by hand\./);
  // bundle 2026.11.27.3 (extension live.132, owner decision 2026-11-27): the one exception, a module the agent created
  // that nobody arranged, through ./mxcodr-live layout (which checks both and refuses otherwise); else a @position
  assert.match(b, /A module you created yourself that nobody arranged: `\.\/mxcodr-live layout --module M`\n  lays it out \(it refuses otherwise\)\. Else give each entity you create a `@position\(x, y\)`\./);
  assert.doesNotMatch(b, /`mxcli layout --module/, 'never mxcli layout with a module: only the extension\'s command');
  assert.ok(b.split('\n').length <= 4, `short: ${b.split('\n').length} lines`);
  assert.ok(at > lr.indexOf('- `exec` runs the whole script on a copy first:') && at < lr.indexOf('- `conflict` means'), 'right after the verdict bullet');
  assert.doesNotMatch(readTemplate('mxcodr.md'), /mxcli layout|no longer overlap/, 'file mode has no exec wrapper: nothing is automatic there');
});

test('bundle 2026.11.28.2 (extension live.142) live rule file: a mendix-studio-pro block is Studio Pro\'s own Terminal agent\'s; the model only with ./mxcodr-live, never its MCP tools; right after the exec bullet; file mode says nothing', () => {
  const d = tmp();
  writeRules(d, ['claude'], { live: true });
  const lr = fs.readFileSync(path.join(d, LIVE_RULE_FILE), 'utf8');
  const at = lr.indexOf('- A `mendix-studio-pro` block in CLAUDE.md or AGENTS.md');
  assert.ok(at > 0, 'the bullet is there');
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3));
  assert.match(b, /is for Studio Pro's own Terminal agent, not for you:\n  change the model only with `\.\/mxcodr-live`, never through the `mendix-studio-pro` MCP tools\./);
  assert.ok(b.split('\n').length <= 2, `short: ${b.split('\n').length} lines`);
  assert.ok(at > lr.indexOf('- Write each model change as an MDL script file') && at < lr.indexOf('- Create or change files'), 'right after the exec bullet');
  assert.doesNotMatch(readTemplate('mxcodr.md'), /mendix-studio-pro/, 'file mode: no Studio Pro open, nothing to say');
});

test('live.74 live rule file: what a turn changed comes from ./mxcodr-live changes, never git; Studio Pro\'s regenerated files are named', () => {
  const t = fs.readFileSync(new URL('../overlay/templates/live.md', import.meta.url), 'utf8');
  assert.match(t, /`\.\/mxcodr-live changes list`/);
  assert.match(t, /`\.\/mxcodr-live changes show --turn <id>`, never git \(the app may not be a repository\)/);
  assert.match(t, /`"by":\n  "studio-pro"` are actions Studio Pro regenerated when it built the app, not yours/);
});

test('live films: the rule file and the film-tests skill name ./mxcodr-live tests film and the Tests tab; file mode does not', () => {
  const t = fs.readFileSync(new URL('../overlay/templates/live.md', import.meta.url), 'utf8');
  assert.match(t, /`\.\/mxcodr-live tests film\n  <file>\[:line\]`/);
  assert.match(t, /\*\*Watch film\*\*/);
  assert.match(t, /A film never changes a test's result\./);
  const d = tmp();
  copySkills(d, ['claude'], undefined, { coverage: false, live: true });
  const live = fs.readFileSync(path.join(d, '.claude/skills/film-tests/SKILL.md'), 'utf8');
  assert.match(live, /`\.\/mxcodr-live tests film <file\.spec\.ts>\[:line\]` instead/);
  assert.match(live, /\*\*Watch film\*\* opens it in a Studio Pro tab/);
  assert.match(live, /fits the request\.\n\n   In the mx-codr pane[\s\S]*--all`\.\n4\. \*\*Give the path\*\*/);
  const f = tmp();
  copySkills(f, ['claude'], undefined, { coverage: false });
  assert.equal(fs.readFileSync(path.join(f, '.claude/skills/film-tests/SKILL.md'), 'utf8'), fs.readFileSync(new URL('../overlay/skills/film-tests/SKILL.md', import.meta.url), 'utf8'));
});

// Hundreds of browser tests must not block the work (2026-11-06): live mode runs the affected tests, and the full
// suite is a proposal to the person, never started unasked. File mode keeps the whole suite.
for (const coverage of [false, true]) {
  test(`live rule file (coverage ${coverage}): tests affected instead of the whole suite; file mode keeps the whole suite`, () => {
    const t = ruleText(SKILLS_DIR.claude, readTemplate('mxcodr.md'), { coverage, live: true });
    assert.doesNotMatch(t, /whole suite|npx playwright test --shuffle/);
    assert.equal(t.match(/`\.\/mxcodr-live tests affected`/g).length, 2);
    assert.match(t, coverage ? /`\.\/mxcodr-live tests affected` is green \(the full suite only when asked\)/ : /then run `\.\/mxcodr-live tests affected` \(never the full suite\nunasked\) and shown it green/);
    const plain = ruleText(SKILLS_DIR.claude, readTemplate('mxcodr.md'), { coverage });
    assert.match(plain, /run the whole suite once and show it passing/);
    assert.match(plain, /npx playwright test --shuffle/);
    assert.doesNotMatch(plain, /tests affected/);
  });
}

test('live mxcodr-live.md: the full suite is a proposal with count, estimate and last run; whole-app changes get a strong recommendation', () => {
  const lr = readTemplate('live.md');
  assert.match(lr, /\*\*Run the affected tests, never the full suite unasked\.\*\*/);
  assert.match(lr, /run `\.\/mxcodr-live tests affected` instead/);
  assert.match(lr, /Its last line, `affected: N run, N passed, 0 failed \(M not selected\)`, is the\n  result to report; `tests status` shows the latest result of every test across runs, not this run/);
  assert.match(lr, /While you\n  work on a test, run only that test \(`\.\/mxcodr-live tests run <file>:<line>` or `--grep`\), never whole spec\n  files; a new spec file, or several new or changed tests, runs once with `tests affected` \(one test app for\n  all of them\), then only its failed tests, one at a time\. Once `tests affected` is green, run no broader\n  Playwright run unless the person asks\. Never run Playwright itself \(Studio Pro has no npm, so `npx` fails\n  here\): always through `\.\/mxcodr-live tests`\./);
  // live.186: a new spec file ran test by test (SheetMmW, 2026-12-09: 8 boots for 8 new tests); one boot instead
  assert.doesNotMatch(lr, /run only that test[^.]*never whole spec\n  files; once/);
  // live.111: no deploy of Studio Pro's run first: the suite runs on a test app of its own
  assert.match(lr, /Both run on a test app made from the model as Studio Pro saved it \(above\), stop after 2 failures, and list\n  each failed test with its error lines, screenshot and error context: read those instead of running the test\n  again to see the error/);
  assert.match(lr, /\*\*The suite runs on a test app of its own\.\*\*/);
  assert.match(lr, /empty database plus the app's after-startup data\*\*, new\n  for every run and deleted after it: the person's database never gets test data/);
  assert.match(lr, /`hint: the test database starts empty: create the data this\n  test needs at its start`/);
  assert.match(lr, /`--on-studio-pro` runs against Studio Pro's run instead, and the\n  test data then stays in the person's database: only when the person asks for it/);
  // 2026-12-04 (second slimming): the smoke tests for a page with only new widgets are tests affected's help, pinned in
  // spikes/studio-pro-ext/translator/test/help-live-rule.test.mjs; the rule points at the help
  assert.match(lr, /\(its help says\n?\s*what it picks; `--list` only prints them\)/);
  assert.match(lr, /only when its own code \(or the file's shared code, or a helper it imports\) changed since\n  it last ran, committed or not/);
  assert.match(lr, /propose the full suite to the person with the line `tests affected` prints \(how many\n  tests, about how long, when it last ran whole\)/);
  for (const w of ['project or module security', 'user roles', 'access rules', 'navigation or menus', 'after-startup microflow', 'a layout', 'the theme']) assert.ok(lr.includes(w), w);
  assert.match(lr, /recommend\n  the full suite strongly in your summary; still their call/);
});

test('live durable-tests: the finishing run and the runs between files are tests affected; file mode keeps the shuffled whole suite', () => {
  const d = tmp(), f = tmp();
  copySkills(d, ['claude'], undefined, { live: true });
  copySkills(f, ['claude']);
  const t = fs.readFileSync(path.join(d, '.claude/skills/durable-tests/SKILL.md'), 'utf8');
  assert.doesNotMatch(t, /whole suite|--shuffle|whole green run/);
  assert.match(t, /2\. \*\*Run the affected tests\*\*: `\.\/mxcodr-live tests affected`/);
  assert.match(t, /propose the full suite with the line it prints; never start it unasked/);
  assert.match(t, /Show its last line, `affected: N run, N passed, 0 failed \(M not selected\)`/);
  // while working only the test worked on; nothing broader after a green tests affected; file mode keeps its text
  assert.doesNotMatch(t, /Run one spec file while you work on it/);
  assert.match(t, /While you work on a test, run only that test \(`\.\/mxcodr-live tests run orders\.spec\.ts:42`, or `--grep '<its title>'`\):\nit deploys a changed model first and lists each failure with its error and screenshot\. Never a whole spec file or\nseveral, except that a new spec file, or several new or changed tests, runs once with `\.\/mxcodr-live tests affected`\n\(one test app for all of them\), then only its failed tests, one at a time; once\n`\.\/mxcodr-live tests affected` is green, run nothing broader unless the person asks\./);
  assert.match(t, /spec file is green, run `\.\/mxcodr-live tests affected`, and again after every third file/);
  const p = fs.readFileSync(path.join(f, '.claude/skills/durable-tests/SKILL.md'), 'utf8');
  assert.match(p, /Run one spec file while you work on it \(`npx playwright test orders\.spec\.ts` in `tests\/`\)/);
  assert.match(p, /2\. \*\*Run the whole suite once, shuffled\*\*/);
  assert.doesNotMatch(p, /tests affected/);
});

test('1.75.11 live rule file: script files are written with the Write or Edit tool, never by shell redirection (that asks every time)', () => {
  const t = fs.readFileSync(new URL('../overlay/templates/live.md', import.meta.url), 'utf8');
  assert.match(t, /Create or change files \(`mdlsource\/\*\.mdl`, tests\) with the Write or Edit tool, never with shell redirection,\n  `printf`, `echo >` or heredocs: those ask the person every time\. Write creates the folder too \(no `mkdir`\)\./);
});

// bundle 2026.11.18.4: Codex, asked to "use Mendix Studio Pro 11.15.0 ... build a working app", created a new Mendix
// project instead of building in the app open in Studio Pro; nothing said the open app is the only target
test('live mxcodr-live.md: the app open in Studio Pro is the only app built in; no reach: stop and tell the person', () => {
  const d = tmp();
  writeRules(d, ['claude'], { live: true });
  const lr = fs.readFileSync(path.join(d, LIVE_RULE_FILE), 'utf8');
  assert.match(lr, /- The app open in Studio Pro is the only app you build in\. Never create another Mendix project or `\.mpr`\n  \(`mxcli new`, a copy of the app, a scratch project\), not even when the request names another Studio Pro version\n  or asks for "a new app": build in this app, and when the request names a different Studio Pro version than this\n  app's \(`\.\/mxcodr-live status` says it\), say so in your summary\./);
  assert.match(lr, /- When you cannot reach Studio Pro \(`\.\/mxcodr-live status` fails\), stop and tell the person what is wrong \(the\n  pane's checklist, its own instruction word for word\) instead of building elsewhere\./);
  assert.ok(lr.indexOf('only app you build in') < lr.indexOf('./mxcodr-live exec <script.mdl>'), 'near the top, before how to write a change');
});

// bundle 2026.11.18.8 (owner, 2026-11-19, Windows, Codex): the agent reported "74/100" from `mxcli report` while the
// pane's Quality tab showed 86/100. The live rule (Claude Code's file, and Codex's AGENTS.md live block, which setup
// copies from it) names the tab's number and overrides mxcli's own report texts by name.
test('live mxcodr-live.md: the app\'s quality score is ./mxcodr-live quality\'s first line (the Quality tab), never mxcli report\'s', () => {
  const d = tmp();
  writeRules(d, ['claude', 'codex'], { live: true });
  const lr = fs.readFileSync(path.join(d, LIVE_RULE_FILE), 'utf8');
  const at = lr.indexOf("- **The app's quality score is the Quality tab's.**");
  assert.ok(at > 0, 'the bullet is there');
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3) > 0 ? lr.indexOf('\n- ', at + 3) : lr.indexOf('\n\n', at));
  assert.match(b, /run `\.\/mxcodr-live quality` after your last model change/);
  assert.match(b, /give its first line,\s+`Best practices N\/100 \(\.\.\.\)`/);
  assert.match(b, /the number the person sees in the pane's Quality tab/);
  assert.match(b, /Never give the score of `\.\/mxcli report`/);
  assert.match(b, /the `assess-quality` skill/);
  assert.match(b, /CLAUDE\.md's\s+"Best Practices Report"/);
  assert.match(b, /only labelled as mxcli's own score/);
  // Codex reads AGENTS.md only up to its project-doc size cap (32 KiB by default); CarFleetCodexSol's AGENTS.md is
  // 36,233 bytes, its live block from byte 12,891, cut inside the tests bullets: the bullet stays near the top
  assert.ok(at < lr.indexOf('- After every exec that lands'), 'early in the list, before problems and the tests bullets');
  assert.ok(at < 6000, `within the first 6,000 characters of the live rule (at ${at})`);
  assert.ok(!/\.\/mxcodr-live quality (intend|unintend|rule-off|rule-on)/.test(lr), 'marking findings stays the person\'s');
});

// bundle 2026.11.18.3 (CarFleetCodexSol, Codex): Plan first for the agents that read AGENTS.md, in their words; the
// extension writes it between its own markers, and an AGENTS.md with nothing else of the person's stays generated
test('plan-first-agents.md: the plan rule without Claude Code\'s tools; its AGENTS.md block counts as generated', async () => {
  const { isScaffoldLeftover, PLAN_START, PLAN_END, MXCLI_BEGIN, MXCLI_END } = await import('../overlay/install.mjs');
  const t = fs.readFileSync(new URL('../overlay/templates/plan-first-agents.md', import.meta.url), 'utf8');
  assert.match(t, /present the plan as your message[\s\S]*end your turn there\. Change nothing until the person approves it\./);
  assert.match(t, /Small changes \(a caption, one\sfield, a bug fix\) go straight ahead/);
  assert.match(t, /task\slist first \(Task list in mx-codr's live rules\)/);
  assert.doesNotMatch(t, /EnterPlanMode|ExitPlanMode|TaskCreate|TodoWrite/);
  // bundle 2026.11.18.5 (owner, Windows, Codex): the plan wrapped in two marker lines of its own, which the pane's
  // bridges turn into the plan card; nothing after the closing line, no approval asked in words
  const lines = t.split('\n');
  assert.ok(lines.includes('<!-- mxcodr:plan -->') && lines.includes('<!-- mxcodr:plan-end -->'), 'both marker lines, each on its own');
  assert.ok(lines.indexOf('<!-- mxcodr:plan -->') < lines.indexOf('<!-- mxcodr:plan-end -->'));
  assert.match(t, /Write nothing after the closing line/);
  assert.match(t, /Requirement and Decision lines/);
  assert.doesNotMatch(t, /mxcodr-plan:(start|end)/, 'never the AGENTS.md block markers inside the block');
  // the extension's source is not in the public repository: compare the markers only where it is
  const permsUrl = new URL('../../spikes/studio-pro-ext/translator/src/permissions.mjs', import.meta.url);
  if (fs.existsSync(permsUrl)) {
    const perms = fs.readFileSync(permsUrl, 'utf8');
    assert.ok(perms.includes(`PLAN_START = "${PLAN_START}", PLAN_END = "${PLAN_END}"`), 'the same markers as the extension writes');
    const cfg = fs.readFileSync(new URL('../../spikes/studio-pro-ext/translator/src/codex-config.mjs', import.meta.url), 'utf8');
    assert.ok(cfg.includes('PLAN_OPEN = "<!-- mxcodr:plan -->", PLAN_CLOSE = "<!-- mxcodr:plan-end -->"'), 'the same plan markers as the bridges read');
  }
  const f = path.join(tmp(), 'AGENTS.md');
  fs.writeFileSync(f, `${MXCLI_BEGIN} -->\nmxcli\n${MXCLI_END}\n\n${PLAN_START}\n${t.trim()}\n${PLAN_END}\n`);
  assert.equal(isScaffoldLeftover('AGENTS.md', f, null), true);
  fs.appendFileSync(f, '\nMine.\n');
  assert.equal(isScaffoldLeftover('AGENTS.md', f, null), false, 'text of the person\'s own still counts');
});

// 2026-11-19 (faster model reads, items 2 and 3): the model on disk (.mxcodr/model/, written by the extension's
// translator, src/model-dump.mjs) is where the agent greps and reads; query is for a fresh read before a change, the
// catalog and a dump that lags; several statements in one query; a long result is read from its file, never re-run.
// One bullet in the live rule, which setup copies into AGENTS.md's live block for Codex and Pi: early, and short.
// 2026-11-20 (A/B of the read changes: Claude Code's tokens did not fall, it read whole files): one `grep -rn`, then
// only the lines around the hits; a whole file only when all of it is needed.
test('live mxcodr-live.md: reading the model is a grep -rn of .mxcodr/model/ and the lines around the hits; query only for fresh reads and the catalog', () => {
  const d = tmp();
  writeRules(d, ['claude', 'codex'], { live: true });
  const lr = fs.readFileSync(path.join(d, LIVE_RULE_FILE), 'utf8');
  const at = lr.indexOf('- Reading the model:');
  assert.ok(at > 0, 'the bullet is there');
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3));
  assert.match(b, /`\.mxcodr\/model\/` has one file per document \(`INDEX\.tsv` lists them\)/);
  assert.match(b, /Find what you need with one `grep -rn` \(several names in one pattern\), then read only the lines around the hits/);
  assert.match(b, /\(Read\s+with offset and limit, or `sed -n 40,90p` on several files in one command\); a whole file only when you need all of\s+it/);
  assert.match(b, /never grep `mprcontents\/`/);
  assert.match(b, /read a document fresh before you change it/);
  assert.match(b, /`search '<text>'`,\s+`show references to M\.Name`, `show context of M\.Name`/);
  assert.match(b, /`INDEX\.tsv`'s\s+state line or\s+`\.\/mxcodr-live model status` says it lags/);
  assert.match(b, /Several statements in one query, never a loop/);
  assert.match(b, /never re-run\s+one to page it: read the `\.mxcodr\/out\/` file it names/);
  assert.match(b, /Check a script first with `\.\/mxcodr-live check <script\.mdl>`/);
  // 2026-11-20 (live.88): what the dump leaves out (model-dump.mjs SKIP; System and add-on modules are no units of the
  // .mpr), and a search before calling something absent
  assert.match(b, /It leaves out System, add-on modules \(`modules\/\*\.mxmodule`\), image and icon collections, page templates and\s+building blocks: when a grep there finds nothing, `\.\/mxcodr-live query "search '<text>'"` before you call it absent\./);
  assert.ok(b.split('\n').length <= 9, `short: ${b.split('\n').length} lines`);
  // 2026-11-20 (live.88, a large app on the Windows VM: `grep -rlniE ... . | grep -v ...` 100.7 s): the project's files are
  // searched with the folders left out by grep itself, never a filter after a pipe; never git grep (it misses tests/.env)
  const g = lr.slice(lr.indexOf("- Searching the project's files"), lr.indexOf('\n- ', lr.indexOf("- Searching the project's files") + 3));
  // 2026-11-20 (bundle 2026.11.20.4): .mxcli too (mxcli's own caches: catalog.db, unit-contents.db, widget definitions)
  assert.match(g, /`grep -rn --exclude=\.env --exclude-dir=\{\.mxcodr,\.mxcodr-test,\.mxcodr-tmp,\.mxcli,mprcontents,deployment,node_modules,\.git,vendorlib,theme-cache,\.mendix-cache\} '<pattern>' \.`/);
  assert.match(g, /never `grep -r \.\.\. \. \| grep -v \.\.\.`: the filter after the pipe does not stop the reading/);
  assert.match(g, /The\s+`\{\.\.\.\}` list needs bash or zsh; in PowerShell or sh give one `--exclude-dir=<name>` per folder\./);
  assert.ok(!/git grep/.test(g) && g.split('\n').length <= 3, g);
  assert.ok(lr.indexOf("- Searching the project's files") === at + b.length + 1, 'right after the read bullet');
  assert.ok(!/DESCRIBE ENTITY Module\.Entity"` \(or `SHOW \.\.\.`\)/.test(lr), 'the old one-line read advice is gone');
  // before the bullets Codex's AGENTS.md size cap can cut (the live block comes last there)
  assert.ok(at < lr.indexOf("- **The app's quality score is the Quality tab's.**") && at < 4000, `early (at ${at})`);
});

// bundle 2026.11.21.5 (live.105, owner request): the pane's unsaved-changes bar tells the person what Studio Pro has not
// saved; the live rule points to it where it asks the person to save (a pointer only, no other change of behaviour)
test('live.md: the unsaved-changes bar, where the rule asks the person to save', () => {
  const lr = readTemplate('live.md');
  assert.match(lr, /ask them to save\n  \(Ctrl\/Cmd\+S, or Save all on the pane's unsaved-changes bar\) and run it again\. Nothing was written\./);
  assert.match(lr, /ask them before you run it, or point them to Save all on the pane's unsaved-changes bar\./);
  assert.doesNotMatch(lr, /summary need not/, 'a pointer only: what the agent says is unchanged');
  assert.equal((lr.match(/unsaved-changes bar/g) || []).length, 2, 'two mentions, no more');
});

// bundle 2026.11.21.6 (live.106, measured owner session): "no change" is what the app's files have; Studio Pro's open
// model may have lost it (drift): the agent never claims more, never asks to save a drifted document, and runs verify
test('live.md: no change is the app\'s files; drift; verify when the person does not see a change', () => {
  const lr = readTemplate('live.md');
  assert.match(lr, /`no change`, `refused by mxcli`, `refused`, `Studio Pro error`, `conflict` or `drift`, and stops at the first/);
  assert.match(lr, /- `no change` means the app's files already have it: say that, never "it is already in Studio Pro" or "in the\n  model" \(`no change \(Studio Pro agrees\)` is the only proof of that\)\. `drift` means Studio Pro's open model lost\n  it: follow its line and never ask the person to save that document\. When the person says they do not see a\n  change in Studio Pro, run `\.\/mxcodr-live verify` and tell them what it says\./);
  assert.ok(lr.indexOf('- `no change` means') > lr.indexOf('- `conflict` means'), 'right after the conflict bullet');
});

// 2026-12-04, models building the same game in Studio Pro: ten green tests while a clicked colour was invisible (a
// CSS rule painted it the background colour; the tests asserted classes), eight green tests and none played the game
// from the first page to the goal, assertions read before the microflow ran, and tests inherited an earlier test's state
test('journey test, what the person sees, settled clicks, own starting state: in the skill (file and live) and in mxcodr-live.md', () => {
  const d = tmp(), f = tmp();
  copySkills(d, ['claude'], undefined, { live: true });
  copySkills(f, ['claude']);
  for (const dir of [d, f]) {
    const t = fs.readFileSync(path.join(dir, '.claude/skills/durable-tests/SKILL.md'), 'utf8');
    assert.match(t, /^## The journey test$/m);
    assert.match(t, /Every request gets at least one test a person could have done by hand\. It starts on the first page a real\nperson sees \(the sign-in page, signed in through its form as a real role with `signIn`, when the app has\nsign-in; the home page otherwise\) and goes through the main task to its goal \*\*only through the UI\*\*/);
    assert.match(t, /computed style \(`toHaveCSS`, `toBeVisible`, or `getComputedStyle` in\n  `page\.evaluate`\), never only its CSS class or the value in the database/);
    assert.match(t, /An `oql` check may follow, never replace it\./);
    assert.match(t, /`clickAndSettle\(page, button, \{ until \}\)`/);
    assert.match(t, /await clickAndSettle\(page, page\.locator\('\.mx-name-Shop_CheckoutButton'\), \{ until: /);
    assert.match(t, /await expect\(badge\)\.toHaveCSS\('background-color', /);
    assert.match(t, /Every test sets up its own starting state, never relying\non what an earlier test left/);
    assert.doesNotMatch(t, /A spec file sets up the data it needs itself/);
  }
  const lr = readTemplate('live.md');
  const b = lr.slice(lr.indexOf('- **Every request gets a journey test**'), lr.indexOf('- **The suite runs on a test app of its own.**'));
  assert.ok(b.length > 0 && b.split('\n').length <= 7, `short: ${b.split('\n').length} lines`);
  for (const w of ['the sign-in page as a real role\n  when the app has sign-in', 'only through the UI', '`toHaveCSS`', 'never only a class name or a database value',
    'an `oql` check may', '`clickAndSettle(page, button, { until })`', 'every test set up its own starting state']) assert.ok(b.includes(w), w);
});

// live.168 (2026-12-04: DeepSeek and Qwen 4 each wrote a throw-away Playwright spec that dumped DOM text and computed
// styles, about ten minutes each, and left it among the tests): look inspect instead, scratch specs in .mxcodr-tmp/
test('live mxcodr-live.md: how a page renders is ./mxcodr-live look inspect, never a throw-away spec', () => {
  const lr = readTemplate('live.md');
  const at = lr.indexOf('- To see how a page renders');
  assert.ok(at > lr.indexOf('## Running the app and testing it'), 'in the testing section');
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3));
  assert.ok(b.split('\n').length <= 4, `short: ${b.split('\n').length} lines`);
  assert.match(b, /run `\.\/mxcodr-live look inspect <widget\|selector>\n  \[--page \/p\/\.\.\.\] \[--as <demo user>\]`, never a throw-away spec; keep any scratch spec in `\.mxcodr-tmp\/`\./);
  // live.170: what is on a page is look snapshot; --do reaches a state first, refused in Ask mode
  // 2026-12-04 (second slimming): --do and Ask mode are the help's (translator test/help-live-rule.test.mjs); the rule
  // names look snapshot and points there
  assert.match(b, /What is\n  on a page \(roles, texts, widget names\): `\.\/mxcodr-live look snapshot` \(`--do` reaches a state first: its help\)\./);
});

// live.183 (owner, 2026-12-09: a Pi session ran ./mxcli lint after green tests and, unasked, split a microflow and added
// access rules because lint warned): lint, report and quality findings are the person's call; only the rules a project
// skill names and what the harness refuses or Studio Pro lists stay the agent's to fix
test('live mxcodr-live.md: lint findings are the person\'s call, the skills\' named rules and problems errors stay the agent\'s', () => {
  const lr = readTemplate('live.md');
  const at = lr.indexOf("- **Lint findings are the person's call.**");
  assert.ok(at > lr.indexOf("- **The app's quality score is the Quality tab's.**"), 'after the quality bullet');
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3));
  assert.ok(b.split('\n').length <= 6, `short: ${b.split('\n').length} lines`);
  assert.match(b, /`\.\/mxcli lint`, `\.\/mxcli report` and `\.\/mxcodr-live quality`/);
  assert.match(b, /never change the app to clear a\n  finding unasked/);
  assert.match(b, /This replaces "The gates, in order" and "Finishing a change" in CLAUDE\.md or AGENTS\.md/);
  const flat = b.replace(/\n {2}/g, ' ');
  for (const w of ['SEC010-SEC013 in `app-security`', 'ARCH001 and CONV008 in `module-structure`', 'MXC001 in `naming-and-captions`', '`check` and `exec` refusals', 'problems` errors', 'failing tests'])
    assert.ok(flat.includes(w), w);
  // the module checklist names its two rules, not the whole lint
  const cl = fs.readFileSync(new URL('../overlay/skills/module-structure/reference/starting-and-checklist.md', import.meta.url), 'utf8');
  assert.match(cl, /`\.\/mxcli lint -p app\.mpr` shows no ARCH001 or CONV008 for the module/);
  assert.ok(!/clean for the module/.test(cl));
  // the same day: a model hunted for syntax to declare a module dependency; the skill says the references' direction
  const ms = fs.readFileSync(new URL('../overlay/skills/module-structure/SKILL.md', import.meta.url), 'utf8');
  const bc = fs.readFileSync(new URL('../overlay/skills/module-structure/reference/boundaries-and-cleanup.md', import.meta.url), 'utf8');
  for (const t of [ms, bc]) { assert.match(t, /## Which module may use which\n/); assert.match(t, /nothing is declared/); assert.ok(!/## Dependencies between modules/.test(t)); }
});

// live.187 (owner, 2026-12-09: in a Pi session two entities were readable by anonymous users with no XPath, SEC007, and
// the model fixed it only because lint printed it as an error): SEC004-SEC008 are the agent's to fix too; guest access a
// request itself needs stays with one line per rule; the guest role never reads personal data or unlimited rows
test('live mxcodr-live.md and app-security: SEC004-SEC008 are the agent\'s to fix, with the one guest-access exception', () => {
  const lr = readTemplate('live.md');
  const at = lr.indexOf("- **Lint findings are the person's call.**");
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3));
  assert.ok(b.split('\n').length <= 6, `short: ${b.split('\n').length} lines`);
  assert.ok(b.replace(/\n {2}/g, ' ').includes('SEC004-SEC008 and SEC010-SEC013 in `app-security`'));
  const sk = fs.readFileSync(new URL('../overlay/skills/app-security/SKILL.md', import.meta.url), 'utf8');
  const g = sk.slice(sk.indexOf('- **Guest access and personal data'), sk.indexOf('\n- ', sk.indexOf('- **Guest access and personal data') + 3));
  assert.ok(g.length > 40, 'the bullet is there');
  assert.ok(g.split('\n').length <= 7, `short: ${g.split('\n').length} lines`);
  const f = g.replace(/\n {2}/g, ' ');
  for (const w of ['SEC004', 'SEC005', 'SEC006', 'SEC007', 'SEC008']) assert.ok(f.includes(w), w);
  assert.match(f, /only when the request itself needs visitors who are not signed in/);
  assert.match(f, /one line per rule in your report/);
  assert.match(f, /guest role never reads personal data, and never a whole entity/);
  assert.match(sk, /\*\*Fix every SEC004-SEC008 and SEC010-SEC013 that `\.\/mxcli lint -p App\.mpr` reports\*\*/);
});

// live.185 (owner, 2026-12-09: a SheetMmS session's rebuild script stopped part-way, its drops already in Studio Pro, and
// the re-run's drops were refused): exec runs the whole script on a copy first and sends nothing when any statement is
// refused there; "the statements before it are already in Studio Pro" holds only for a stop in Studio Pro itself
test('live mxcodr-live.md: exec\'s dry run on a copy: a refusal there sends nothing, the whole script runs again', () => {
  const lr = readTemplate('live.md');
  const at = lr.indexOf('- `exec` runs the whole script on a copy first:');
  assert.ok(at > 0, 'the exec bullet opens with the dry run');
  const b = lr.slice(at, lr.indexOf('\n- ', at + 3));
  assert.match(b, /^- `exec` runs the whole script on a copy first: a refusal there sends nothing \(all are listed; fix, run all again\)\.\n  Then one line per statement:/);
  assert.match(b, /stops at the first\n  statement that does not land\. Those before it are in Studio Pro: fix the failing one, run it and the rest in a new script\.$/);
  assert.doesNotMatch(b, /run only it and the ones after it/, 'never said of a refusal in the dry run');
  assert.ok(b.split('\n').length <= 4, `short: ${b.split('\n').length} lines`);
});
