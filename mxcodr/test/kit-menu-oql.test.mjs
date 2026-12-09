// live.180: two kit changes from Qwen 4 sessions (2026-12-04/05), run without an app or a browser (as kit-settle.test.mjs
// does): oql()'s error for a system attribute the entity does not store, and openMenuItem, which clicks the menu item a
// person can click (not the off-canvas sidebar copy Playwright calls visible).
import './temp-root.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as nodeModule from 'node:module';
import { pathToFileURL } from 'node:url';

const strip = nodeModule.stripTypeScriptTypes;
const skip = strip ? false : 'needs Node >= 22.13 (node:module stripTypeScriptTypes)';

const FAKES = `
export const Page = undefined, Locator = undefined, APIRequestContext = undefined;
export const request = { newContext: async o => ({ options: o }) };
export const expect = () => ({ toBeVisible: async () => {} });
expect.poll = () => ({ toBeGreaterThan: async () => {} });
export const test = { extend: fixtures => ({ fixtures }) };
export const execFileSync = () => { throw new Error(globalThis.__oqlError ?? 'no app in this test'); };
`;

async function loadKit() {
  const app = fs.mkdtempSync(path.join(os.tmpdir(), 'mxkit-'));
  const dir = path.join(app, 'tests');
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'fakes.mjs'), FAKES);
  const src = strip(fs.readFileSync(new URL('../overlay/templates/tests/mx-impl.ts', import.meta.url), 'utf8'))
    .replace(/from '@playwright\/test'/, "from './fakes.mjs'")
    .replace(/from 'node:child_process'/, "from './fakes.mjs'");
  fs.writeFileSync(path.join(app, 'App.mpr'), '');
  fs.writeFileSync(path.join(dir, 'mx.mjs'), `const __dirname = ${JSON.stringify(dir)};\n${src}`);
  return import(pathToFileURL(path.join(dir, 'mx.mjs')).href);
}
const kit = skip ? null : await loadKit();

// measured (SheetMmJ, SheetMmF): the error as the test saw it through the run's channel
const MEASURED = "OQL error: Can't find attribute with name 'createdDate' in entity 'Mastermind.Game' and can't find association with name 'g.createdDate' in entity 'g' (alias for 'Mastermind.Game') and can't find table by name 'g.createdDate' in entity 'g' (alias for 'Mastermind.Game') while parsing path 'g.createdDate'";

test('live.180: oql names the missing system attribute and what to query by instead', { skip }, () => {
  try {
    globalThis.__oqlError = `Command failed: ./mxcli oql\nError: ${MEASURED}`;
    assert.throws(() => kit.oql('select g.ID from Mastermind.Game as g order by g.createdDate desc limit 1'), e => {
      assert.match(e.message, /Can't find attribute with name 'createdDate'/); // mxcli's text kept
      assert.match(e.message, / Mastermind\.Game stores no createdDate: Mendix keeps it only when the entity's system attribute is enabled \(in MDL an attribute of type autocreateddate\)\. Query the object by its id instead \(e\.g\. the id the page call or captureOperation used\), or add the attribute\.$/);
      return true;
    });
    globalThis.__oqlError = "Error: OQL error: Can't find attribute with name 'changedBy' in entity 'Shop.Order' and ...";
    assert.throws(() => kit.oql('select o.changedBy from Shop.Order as o'), /Shop\.Order stores no changedBy[^]*autochangedby/);
    // another OQL error, an attribute of the app's own: unchanged
    for (const other of ["Error: OQL error: Can't find attribute with name 'Score' in entity 'Mastermind.Game'", 'Error: no app answers']) {
      globalThis.__oqlError = other;
      assert.throws(() => kit.oql('select 1'), e => e.message.endsWith(other) && !/stores no/.test(e.message));
    }
  } finally { delete globalThis.__oqlError; }
});

// A fake page for openMenuItem: elements with a caption, a box and whether the pointer reaches them at their centre.
// evaluateAll runs the kit's own function on them, with a fake window and document.
function menuPage(items, { appearAfterMs = 0 } = {}) {
  const t0 = Date.now();
  const els = items.map(it => ({
    ...it, textContent: `\n  ${it.text}  `, clicks: 0,
    getBoundingClientRect: () => it.box,
    contains: other => other === it.child,
  }));
  globalThis.window = { innerWidth: 1280, innerHeight: 720 };
  globalThis.document = { elementFromPoint: (x, y) => { for (const el of els) { const b = el.box; if (el.onTop && x >= b.left && x < b.left + b.width && y >= b.top && y < b.top + b.height) return el.child ?? el; } return { other: true }; } };
  const page = {
    els,
    on() {}, off() {},
    locator: sel => sel.includes('menuitem')
      ? {
        evaluateAll: async fn => fn(Date.now() - t0 >= appearAfterMs ? els : []),
        nth: i => ({ click: async () => { els[i].clicks++; }, toString: () => `menu item ${i}` }),
      }
      : { first() { return this; }, isVisible: async () => false, waitFor: async () => {} },
  };
  return page;
}
const box = (left, top) => ({ left, top, width: 120, height: 40 });

test('live.180: openMenuItem clicks the item a person can click, not the off-canvas sidebar copy', { skip }, async () => {
  try {
    // SheetMmJ: the sidebar copy first in the DOM, off-canvas (left of the window); the top bar's item in view
    const page = menuPage([
      { text: 'Play Mastermind', box: box(-300, 100), onTop: false },
      { text: 'Home', box: box(10, 10), onTop: true },
      { text: 'Play Mastermind', box: box(140, 10), onTop: true, child: { icon: true } },
    ]);
    await kit.openMenuItem(page, 'Play Mastermind', { timeout: 2000 });
    assert.deepEqual(page.els.map(e => e.clicks), [0, 0, 1]);
    // in the window but covered (the placeholder intercepts pointer events): not clicked, the error names what is in view
    const covered = menuPage([{ text: 'Play Mastermind', box: box(140, 10), onTop: false }, { text: 'Home', box: box(10, 10), onTop: true }]);
    await assert.rejects(kit.openMenuItem(covered, 'Play Mastermind', { timeout: 300 }),
      /openMenuItem: no menu item "Play Mastermind" a person can click within 0\.3 s \(1 with that text, none in view: a hidden sidebar copy, or a sub-menu not opened\); the menu items in view: "Home"/);
    assert.equal(covered.els[0].clicks, 0);
    // exact caption only, and the menu rendered a moment after the sign-in
    const late = menuPage([{ text: 'Play Mastermind again', box: box(10, 10), onTop: true }, { text: 'Play Mastermind', box: box(140, 10), onTop: true }], { appearAfterMs: 250 });
    await kit.openMenuItem(late, 'Play  Mastermind', { timeout: 3000 });
    assert.deepEqual(late.els.map(e => e.clicks), [0, 1]);
  } finally { delete globalThis.window; delete globalThis.document; }
});
