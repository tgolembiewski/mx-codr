// live.153: the bundle's tests leave nothing in the temp folder. Each test file imports ./temp-root.mjs first, which
// points os.tmpdir() (and what the file starts) at a folder of the run's own, removed at exit; before that, 2,500
// newapp-test-*, 2,300 mxkit-live-* and 760 "mxcodr rt-*" folders were left per few weeks of runs.
import './temp-root.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMP_ROOT_ENV, PREFIX } from './temp-root.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

test('every bundle test file imports ./temp-root.mjs before anything else', () => {
  const missing = fs.readdirSync(here).filter(f => f.endsWith('.test.mjs'))
    .filter(f => !/^(?:\/\/[^\n]*\n|\s*\n)*import '\.\/temp-root\.mjs';/.test(fs.readFileSync(path.join(here, f), 'utf8')));
  assert.deepEqual(missing, [], 'these test files make temp folders outside the run\'s own folder');
});

test("this file's temp folder is the run's own folder, inside the real temp folder", () => {
  const root = process.env[TEMP_ROOT_ENV];
  assert.ok(root && path.basename(root).startsWith(PREFIX), `${TEMP_ROOT_ENV} is ${root}`);
  assert.equal(os.tmpdir(), root);
  assert.ok(fs.statSync(root).isDirectory());
});
