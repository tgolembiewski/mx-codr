// live.124 (bundle 2026.11.24.1): every child_process call the bundle ships says windowsHide: true. Measured in the
// Windows VM (Studio Pro 11.12.8, 2026-11-24): a node script the pane starts has no visible console, and each console
// program it spawned without the option (mxcli.exe, git) flashed a black window of its own.
import './temp-root.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanSource, offenders } from './windows-hide-scan.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.resolve(here, '..');

/** Calls that open something for the person, where a hidden start could hide it too: "file name kind" -> why. */
export const ALLOWED = {
  // cmd /c start <file>: the browser the person asked to see the themes in; run from a terminal (install.sh), whose
  // console cmd shares
  'overlay/lib/theme.mjs spawn call': 'opens the theme preview in the browser',
};

test('scanner: multi-line options, comments and strings, injected defaults, namespaces and require', () => {
  const src = [
    "import { spawnSync as run1, spawn } from 'node:child_process';",
    "import * as cp from 'child_process';",
    'run1(a, [b], {',
    '  cwd: x,',
    '  windowsHide: true,',
    '});',
    "run1(a, [b], { cwd: x }); // windowsHide: true only in a comment",
    "spawn(a, ['windowsHide: true'], {});",
    'export function f({ run = run1 } = {}) { return run(a); }',
    "cp.execFile('x', [], { windowsHide: true }, () => {});",
    'cp.exec(`echo ${y ? "a" : "b"}`);',
    "require('node:child_process').spawnSync(a, [], { stdio: 'ignore', windowsHide: true });",
    "const t = s.replace(/spawn\\(/g, '');",
  ].join('\n');
  assert.deepEqual(scanSource(src).map(u => `${u.line} ${u.name} ${u.kind} ${u.hidden}`), [
    '3 spawnSync call true',
    '7 spawnSync call false',
    '8 spawn call false',
    '9 spawnSync reference false',
    '10 execFile call true',
    '11 exec call false',
    '12 spawnSync call true',
  ]);
});

test('scanner: windowsHide: false or a variable does not count', () => {
  const src = "import { spawnSync } from 'node:child_process';\nspawnSync(a, [], { windowsHide: false });\nspawnSync(a, [], { windowsHide: hide });";
  assert.deepEqual(scanSource(src).map(u => u.hidden), [false, false]);
});

test('every child_process call in the bundle hides its console on Windows', () => {
  const found = offenders([path.join(bundle, 'overlay')], bundle);
  const key = l => l.replace(/:\d+ /, ' ');
  const left = found.filter(l => !(key(l) in ALLOWED));
  assert.deepEqual(left, [], `child_process calls without windowsHide: true (or a child_process function passed on, whose real call cannot be checked):\n${left.join('\n')}`);
  for (const k of Object.keys(ALLOWED)) assert.ok(found.some(l => key(l) === k), `ALLOWED names a use that is gone: ${k}`);
});
