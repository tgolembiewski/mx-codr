// openPage in the kit's tests/mx-impl.ts (2026-12-04: a test opened /p/<Name> for pages that have no URL; Mendix showed
// the home page and two runs were lost), run without an app or a browser as kit-settle.test.mjs does: the TypeScript
// stripped by Node, @playwright/test swapped for fakes, a fake page whose goto lands on what the "app" shows.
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

// routes: path -> { url (where the browser ends), shows: [selectors visible there] }; an unknown path is the home page.
function fakeApp(routes) {
  const home = { url: 'http://127.0.0.1:8080/', shows: ['.mx-name-HomeHeading'] };
  const page = {
    at: null, gotos: [],
    goto: async p => { page.gotos.push(p); page.at = routes[p] ?? home; },
    url: () => page.at?.url ?? 'about:blank',
    locator: sel => ({
      first() { return this; },
      isVisible: async () => !!page.at?.shows.includes(sel),
      waitFor: async ({ timeout }) => {
        const until = Date.now() + timeout;
        while (!page.at?.shows.includes(sel)) { if (Date.now() > until) throw new Error(`timeout: ${sel}`); await sleep(10); }
      },
      toString: () => `locator('${sel}')`,
    }),
  };
  return page;
}

test('openPage: a page with that URL shows its marker and openPage returns', { skip }, async () => {
  const page = fakeApp({ '/p/things': { url: 'http://127.0.0.1:8080/p/things', shows: ['.mx-name-ThingsGrid'] } });
  await kit.openPage(page, '/p/things', { expect: '.mx-name-ThingsGrid' });
  await kit.openPage(page, '/p/things', { expect: page.locator('.mx-name-ThingsGrid') });
  assert.deepEqual(page.gotos, ['/p/things', '/p/things']);
});

test('openPage: a page without a URL (the home page shown instead) fails, naming the path and the way a person opens it', { skip }, async () => {
  const page = fakeApp({});
  await assert.rejects(kit.openPage(page, '/p/Thing_Edit', { expect: '.mx-name-ThingEditForm', timeout: 300 }),
    /^Error: openPage: \/p\/Thing_Edit did not show \.mx-name-ThingEditForm within 0\.3 s; the browser is at http:\/\/127\.0\.0\.1:8080\/\. This page has no URL \(or it is not \/p\/Thing_Edit\): open it the way a person does, from the menu or a button$/);
  // the address bar may also stay on the path (not measured): the marker still decides
  const stays = fakeApp({ '/p/Thing_Edit': { url: 'http://127.0.0.1:8080/p/Thing_Edit', shows: ['.mx-name-HomeHeading'] } });
  await assert.rejects(kit.openPage(stays, '/p/Thing_Edit', { expect: '.mx-name-ThingEditForm', timeout: 300 }), /This page has no URL \(or it is not \/p\/Thing_Edit\)/);
});

test('openPage: the login form instead is named as that, not as a missing URL', { skip }, async () => {
  const page = fakeApp({ '/p/admin': { url: 'http://127.0.0.1:8080/login.html?messageCode=403#/p/admin', shows: ['#usernameInput'] } });
  await assert.rejects(kit.openPage(page, '/p/admin', { expect: '.mx-name-AdminGrid', timeout: 300 }),
    /^Error: openPage: \/p\/admin shows the login form \(at http:\/\/127\.0\.0\.1:8080\/login\.html\?messageCode=403#\/p\/admin\): sign in first, or this role may not open the page$/);
});

test('durable-tests says a page without a URL is opened through the menu or a button, with openPage for one that has a URL', () => {
  const skill = fs.readFileSync(new URL('../overlay/skills/durable-tests/SKILL.md', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  assert.match(skill, /Only a page with a URL \(`Url:`\) opens by it: `openPage\(page, '\/p\/<url>', \{ expect \}\)` fails when it shows another page\. A page without a URL is opened through the menu or a button, never by `goto`: Mendix shows the home page instead, without an error\./);
  assert.match(skill, /dialog helpers, `openPage`, `clickAndSettle`/);
});
