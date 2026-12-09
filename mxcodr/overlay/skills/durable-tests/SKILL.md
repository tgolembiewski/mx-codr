---
name: durable-tests
description: "What deserves a test and how to keep it: plain `@playwright/test` under `tests/` on the starter kit `tests/mx.ts` (sign-in and sign-out that never leak a session, dialogs, grids, one OQL read per test, forged calls), one worker, the whole suite early; a journey test from the first page to the goal, asserting what the person sees, with settled clicks; a flow per role, both sides of every rule, row isolation per scoped entity, every published service, every delete behaviour, every upload, values and orders not page opens. Use after the model compiles and the app boots with its seed, before you call a feature finished."
---

# Durable tests

Every check you make of the running app becomes a test you can run again. A feature that has been built
but not proven is not finished, and the person who finds out is the user, clicking through the app.

## Finishing: what done means

Before you say the work is finished, in this order:

1. **Close the suite against the request.** Print a table `requirement -> test that asserts it`, one row
   per requirement of the person's request (the request file the installer stored, or the prompt), taken
   sentence by sentence. A row without a test is work not done: write that test first, both sides of
   every rule (allowed and refused).
2. **Run the whole suite once, shuffled**: `npx playwright test --shuffle` in `tests/`, in the foreground,
   with a tool timeout longer than the run. Show its output passing, with `sessions left: 0` as its last
   line; the random order proves the tests do not depend on order. If a test stays red, say which and why.
3. **Never silence the kit.** A leaked session of a signed-in user fails the test that leaked it, by name,
   and the run's last line. Fix that test; never edit `tests/mx.ts`, `tests/mx-impl.ts` or `tests/mx.teardown.ts` to ignore a
   user, count fewer sessions or skip a check.

Browser vocabulary: mxcli's `test-app`; OQL checks: `verify-with-oql`; logic tests: `test-microflows`. The
`reference/` files hold the detail behind the short rules here: open one when a section points at it.

## Order of work

1. Build the domain model, security, the flows and the seed (an after-startup microflow), checking each
   script with `./mxcli check` before `exec`, and `./mxcli docker check -p App.mpr` once it compiles.
2. Boot the app (`./mxcli run --local`); after each change, apply it and wait as `reference/running-the-app.md`
   says (never `sleep`).
3. Then feature by feature: write its tests and make them pass. A failing test is either the app or the
   test being wrong; find out which before changing anything.
4. Right after the first whole green run, the finishing steps above. Microflow tests, notes and tidying
   are optional and come after.
5. A bug fix is the one exception: first a test that fails on the bug, then the fix, then green.

Run one spec file while you work on it (`npx playwright test orders.spec.ts` in `tests/`). **After the second
spec file is green, run the whole suite once, and again after every third file**: leaks, coupling between
tests and order dependence show only across files, and found late they cost a long failing run. After each
file's first green run, `./mxcli oql -p App.mpr --json "select count(s.ID) as N from System.Session as s"`
answers `[{"N":"0"}]`, or that file leaks a session.

**Give the command that runs tests a timeout longer than the run** (the tool's own timeout; a suite of 60
tests takes about 3 min).

## Setup

- `tests/` holds the starter kit (one worker; `baseURL` from `APP_URL`, so `page.goto` is relative, `/p/orders`).
- Only a page with a URL (`Url:`) opens by it: `openPage(page, '/p/<url>', { expect })` fails when it shows
  another page. A page without a URL is opened through the menu or a button, never by `goto`: Mendix shows the
  home page instead, without an error.
- Install with `npm install` in `tests/` (the kit's `package.json` pins `@playwright/test` 1.64.1; do not
  install another version).
- Your own pages, users, home markers and flows go in `tests/helpers.ts`, which imports the kit:
  `import { signIn, signOut, oql } from './mx';`. A spec takes `test` and `expect` from the kit, not from
  `@playwright/test`: `import { test, expect } from './mx';`. That one line adds the per-test session check.
- Passwords of demo users are not in the model (`DESCRIBE DEMO USER` masks them); put them in
  `tests/.env` as `DEMO_PASSWORD=...` (the kit reads it), never in a spec.
- Before the first selector or expected value, and again when a locator times out or a value differs (before
  any explore spec), read `reference/mendix-dom.md`: how Mendix renders
  logins, dialogs, grids, comboboxes, decimals, member access and refusals.

`tests/mx.ts` lists every helper with its signature and what it does: `signIn` and `signOut` (never a leaked
session), `test` and `expect` (with the per-test session check), `sessionsLeft`, `oql` (one read as administrator),
`apiContext`, `marker`, grid, combobox, input and dialog helpers, `openPage`, `clickAndSettle`, `captureOperation` and `forgeOperation`
(section "Proving a refusal"), `retrieveByIds`. Read it before your first spec; never `mx-impl.ts` (its code).

**Sign out with the kit's `signOut` at the end of every signed-in test** (`test.afterEach`): past six
sessions a sign-in fails, which reads as a broken feature. A spec that never signs in needs no `signOut`.
Why sessions leak, guest sessions, and what to do when the limit is hit: `reference/running-the-app.md`.

```ts
const [order] = oql(`select o.Status as Status, o.ApprovalStatus as Approval from Shop."Order" as o where o.Number = '${number}'`);
expect(order).toEqual({ Status: 'Created', Approval: 'Pending' });
```

No regular expressions over the text table, and no helper per column.

Widgets are found by `.mx-name-<widget name>`, never by generated ids or row positions. Type with
`locator.fill()` and then press Tab: Mendix commits an input on blur, and a click on Save straight
after a fill can save the old value. From `test-app`, take the vocabulary but not its
`querySelector(...) !== null` checks: those prove that a widget exists, not what it shows.

## The journey test

Every request gets at least one test a person could have done by hand. It starts on the first page a real
person sees (the sign-in page, signed in through its form as a real role with `signIn`, when the app has
sign-in; the home page otherwise) and goes through the main task to its goal **only through the UI**: no
`page.goto` past that first page, no OQL or forged call to set up a step or skip one. Its reasons and the full example: `reference/journey-test.md`.

- **Assert what the person sees**: the visible text, and when a state shows as a colour or as shown or
  hidden, the element's computed style (`toHaveCSS`, `toBeVisible`, or `getComputedStyle` in
  `page.evaluate`), never only its CSS class or the value in the database. An `oql` check may follow, never replace it.
- **Wait for Mendix after every click that runs a microflow**: `clickAndSettle(page, button, { until })`,
  with `until` the state the click leads to; a plain `click()` lets the next line read the old page.

```ts
import { test, expect, signIn, signOut, rowOf, clickAndSettle } from './mx';

test.afterEach(async ({ page }) => signOut(page));

test('a customer orders a mug, from the sign-in page to the confirmation', async ({ page }) => {
  await signIn(page, 'customer', '.mx-name-Home_ShopButton');     // the sign-in form, as the real role
  await clickAndSettle(page, page.locator('.mx-name-Home_ShopButton'), { until: page.locator('.mx-name-Shop_ProductGrid') });
  await clickAndSettle(page, rowOf(page, 'Shop_ProductGrid', 'Blue mug').getByRole('button', { name: 'Add to cart' }),
    { until: page.getByText('1 item in your cart') });
  await clickAndSettle(page, page.locator('.mx-name-Shop_CheckoutButton'), { until: page.locator('.mx-name-Order_StatusBadge') });
  const badge = page.locator('.mx-name-Order_StatusBadge');
  await expect(badge).toHaveText('Placed');                               // the text the person reads
  await expect(badge).toHaveCSS('background-color', 'rgb(25, 135, 84)');  // and the colour they see
});
```

## What deserves a test

Each line is a test or a few, not a page visit; each case in full: `reference/what-to-test.md`.

- **A role**: as each demo user's role, something only it sees. **A main flow per role**: start to result,
  what the user sees and the row in the data.
- **A rule**: both sides, allowed as the permitted role and refused as the other (next section).
- **A row-scoped entity**: as each scoped role, on its data widget, its own row shown and another user's not
  (`toContainText` / `not.toContainText`); OQL reads as administrator, so it proves no isolation.
- **A workflow user task**: each outcome, by the person it targets; a user it does not target refused.
- **A published REST or OData service**: each operation as a user who may (status and content); without
  credentials refused (401 or 403).
- **A delete behaviour**: cascade (the other rows gone, by OQL) or prevent (the message, the row still there).
- **An upload**: `setInputFiles` on `.mx-name-<uploader> input[type=file]` (a fixture in `tests/fixtures/`), then the result.
- **A message**: four words of it in a row. **A value, total, order or format**: the request's own literal,
  never one read back from the app. **A seed**: restart, it came back; run twice, nothing changed.

## Proving a refusal

Attempt the forbidden action as the role that must not do it, and assert that the server refuses; the
allowed side as the permitted role in the same file. Cheapest first: **a URL** (the login page,
`#usernameInput`, and none of the page's content), **an API request** (401 or 403, data unchanged), **a
microflow** (`captureOperation` as the permitted role, `forgeOperation` as the refused one: 560 with
`failed for security reasons` in the body, nothing changed, the same call 200 for the permitted role).
A hidden button alone proves nothing. Never add a button, widen access or lower security so a test can see
a message. The steps in full, and what cannot be forged: `reference/what-to-test.md`.

## The rules that keep a suite honest

Each rule in full, with its reasons: `reference/honest-suite.md`.

**Never edit a test to make it pass.** If the criterion was wrong, say so, agree the new one, and change
the test as its own visible step. **Never delete, skip or comment out a red test to finish**: report it red.
**A bug fix gets a test first.**

**Assert content, not existence**: the text, the value, the row behind it; a state shown by colour or
visibility by its computed style (`toHaveCSS`). **Count rows in the data, not in the grid** (OQL before and
after). **A test owns its record**: a marker no seeded row can carry (`MARK-${Date.now()}`), and it filters,
opens and asserts on exactly that marker.

**Every test passes alone and in any order.** Every test sets up its own starting state, never relying
on what an earlier test left; a test that resets or deletes data lives in its own file and restores the seed.

**The suite passes on a clean seed**: a test that needs data or a state creates it at its start (under
mx-codr every run starts on an empty database plus the after-startup data). What the app itself needs lives
in its after-startup microflow, idempotent. **A test that must reload to see what it just saved has found a
bug**: fix the app (commit with refresh). **Dates**: find a row by its own text, never by its time.

A test must not: make no assertion; end on an action with no assertion after it; accept either of two
messages (`expect(a.or(b))`); wait a fixed time and then assert only absence; wrap an `expect` in
`.catch(...)`; assert the absence of `.mx-name-X` when no page has a widget named X. Assert what the state
shows, then what it must not show.

Microflow tests are optional, never mandatory: only for logic no screen reaches (`reference/what-to-test.md`).
