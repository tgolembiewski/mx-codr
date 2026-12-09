// clickAndSettle in the kit's tests/mx-impl.ts, run without an app or a browser (as kit-signout.test.mjs does): the
// TypeScript stripped by Node, @playwright/test and node:child_process swapped for fakes, and a fake page that emits
// Playwright's request events for the /xas/ calls a click starts and shows or hides Mendix's progress indicator.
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
export const execFileSync = () => { throw new Error('no app in this test'); };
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
const sleep = ms => new Promise(r => setTimeout(r, ms));

// onClick(page) runs when the button is clicked: it starts requests (page.start(url) -> a finish function) and shows
// or hides the progress indicator (page.progress = true/false). visible holds the selectors that are shown.
function fakePage(onClick = () => {}) {
  const handlers = { request: new Set(), requestfinished: new Set(), requestfailed: new Set() };
  const emit = (ev, r) => { for (const h of handlers[ev]) h(r); };
  const page = {
    progress: false, visible: new Set(), clicks: 0,
    on: (ev, h) => handlers[ev].add(h),
    off: (ev, h) => handlers[ev].delete(h),
    listeners: () => Object.values(handlers).reduce((n, s) => n + s.size, 0),
    start(url, method = 'POST') {
      const r = { url: () => `http://127.0.0.1:8080${url}`, method: () => method };
      emit('request', r);
      return (ok = true) => emit(ok ? 'requestfinished' : 'requestfailed', r);
    },
    locator: sel => ({
      first() { return this; },
      isVisible: async () => (sel.includes('.mx-progress') ? page.progress : page.visible.has(sel)),
      waitFor: async ({ timeout }) => {
        const until = Date.now() + timeout;
        while (!page.visible.has(sel)) { if (Date.now() > until) throw new Error(`timeout: ${sel}`); await sleep(10); }
      },
      toString: () => `locator('${sel}')`,
    }),
  };
  page.button = { click: async () => { page.clicks++; onClick(page); }, toString: () => "locator('.mx-name-SaveButton')" };
  return page;
}

test('clickAndSettle waits for the /xas/ call the click started, also one that starts a tick later and its follow-up', { skip }, async () => {
  let finishedAt = 0;
  const page = fakePage(p => {
    setTimeout(() => { // the microflow's call, a tick after the click
      const done = p.start('/xas/');
      setTimeout(() => {
        done();
        const next = p.start('/xas/'); // the refresh it triggers
        setTimeout(() => { next(); finishedAt = Date.now(); }, 200);
      }, 400);
    }, 30);
  });
  const t = Date.now();
  await kit.clickAndSettle(page, page.button);
  assert.ok(finishedAt > 0, 'returned only after both /xas/ calls finished');
  assert.ok(Date.now() - finishedAt >= 250, 'and a quiet window after the last one');
  assert.ok(Date.now() - t < 3000);
  assert.equal(page.listeners(), 0, 'its request listeners are removed');
});

test('clickAndSettle ignores requests that are not /xas/, and waits for the progress indicator to go', { skip }, async () => {
  let hiddenAt = 0;
  const page = fakePage(p => {
    p.start('/img/logo.png', 'GET'); // never finishes: not Mendix's call
    p.progress = true;
    setTimeout(() => { p.progress = false; hiddenAt = Date.now(); }, 500);
  });
  await kit.clickAndSettle(page, page.button);
  assert.ok(hiddenAt > 0, 'returned only after the progress indicator was gone');
});

test('clickAndSettle with until: a locator waits until it is visible, a function until it returns true', { skip }, async () => {
  const page = fakePage(p => { setTimeout(() => p.visible.add('.mx-name-Result'), 600); });
  await kit.clickAndSettle(page, page.button, { until: page.locator('.mx-name-Result') });
  assert.ok(page.visible.has('.mx-name-Result'));
  let n = 0;
  await kit.clickAndSettle(fakePage(), page.button, { until: () => ++n >= 5 });
  assert.ok(n >= 5);
});

test('clickAndSettle times out on a /xas/ call that never finishes, naming it, the button and the timeout', { skip }, async () => {
  const page = fakePage(p => { p.start('/xas/'); });
  const t = Date.now();
  await assert.rejects(kit.clickAndSettle(page, page.button, { timeout: 700 }),
    /^Error: clickAndSettle: after the click on locator\('\.mx-name-SaveButton'\), 1 \/xas\/ request\(s\) still in flight \(POST \/xas\/\) within 0\.7 s$/);
  assert.ok(Date.now() - t < 2000, 'bounded by the timeout');
  assert.equal(page.listeners(), 0, 'its request listeners are removed after a failure too');
});

test('clickAndSettle times out on a progress indicator that stays, and on an until that never comes', { skip }, async () => {
  const stuck = fakePage(p => { p.progress = true; });
  await assert.rejects(kit.clickAndSettle(stuck, stuck.button, { timeout: 500 }),
    /the progress indicator \(\.mx-progress, \.mx-progress-indicator\) still shown within 0\.5 s/);
  const page = fakePage();
  await assert.rejects(kit.clickAndSettle(page, page.button, { until: page.locator('.mx-name-Never'), timeout: 600 }),
    /after the click on locator\('\.mx-name-SaveButton'\), locator\('\.mx-name-Never'\) not visible \(timeout: \.mx-name-Never\) within 0\.6 s/);
  // a strict-mode error (two elements match) is named as it is, not reported as a timeout
  const two = fakePage();
  two.locator = sel => ({ ...page.locator(sel), waitFor: async () => { throw new Error(`strict mode violation: ${sel} resolved to 2 elements\n  1) ...`); } });
  const t = Date.now();
  await assert.rejects(kit.clickAndSettle(two, two.button, { until: two.locator('text=1 item') }),
    /locator\('text=1 item'\) not visible \(strict mode violation: text=1 item resolved to 2 elements\) within 15 s$/);
  assert.ok(Date.now() - t < 2000, 'at once, not after the timeout');
  await assert.rejects(kit.clickAndSettle(page, page.button, { until: () => false, timeout: 600 }),
    /the until condition still false within 0\.6 s/);
});
