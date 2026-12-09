# The rules that keep a suite honest

The durable-tests skill states each rule in a line; here is each one in full, with the reasons.

## The rules that keep a suite honest

**Never edit a test to make it pass.** If the test is wrong, the criterion was wrong: say so, agree the
new one, and change the test as its own visible step.

**Never delete, skip or comment out a red test to finish.** A red test is work not done. Report it red.

**A bug fix gets a test first**: red on the bug, then the fix, then green.

**Assert content, not existence**: the text, the value and the row behind it. A widget that exists passes
on an empty grid and on an error page. A state the person sees by colour or visibility is asserted by the
computed style (`toHaveCSS`), not by a class name.

**Count rows in the data, not in the grid.** A grid shows one page of rows, so "one order was added"
read from its visible rows compares 20 with 20. Count with OQL, as a before and after inside the test,
or count only the rows carrying the test's own marker.

**A test owns its record.** It creates what it checks, with a marker no seeded row can carry
(`MARK-${Date.now()}` in a number, name or title), and filters, opens and asserts on exactly that
marker. A prefix or a common word also matches seeded rows. After typing into a filter, wait for the
row with the marker: the grid first shows its unfiltered first page.

**Every test passes alone and in any order.** Every test sets up its own starting state, never relying
on what an earlier test left: data the tests only read may come from the file's `beforeAll`, but a state a
test changes (a game in progress, a chosen level, a cart) is made by that test at its start or reset in
`beforeEach`, never left for the next test or another file. A test that resets or deletes data lives in
its own file and restores the seed afterwards. Assert relative to what the test itself created or read
just before (a count before and after, a row it made), never a fixed number of rows in the database.

**The suite passes on a clean seed.** Drop the database, boot, and every test is still green. A test
that needs a state (a cancelled order, an overdue invoice) creates it through the app at its start.
Under mx-codr this is how every run starts: `./mxcodr-live tests` boots a test app whose database is empty
plus the after-startup data, and deletes it after the run. A test that needs a product or a category makes
it first (through the UI, or a setup step in `beforeAll`); a failure on an empty list, drop-down or an OQL
count of 0 comes with the hint `the test database starts empty: create the data this test needs at its start`.
What the app itself needs lives in its after-startup microflow, idempotent, never in a one-off
`exec`, a hand-run SQL insert or a test.

**A test that must reload to see what it just saved has found a bug.** Fix the app (commit with
refresh), not the test.

**Dates.** A page shows and takes local time; the database and OQL hold UTC. Find the row a test made
by its own text, never by its time, and check a time on the page.

## What a test must not be

A passing test that proves nothing hides the gap. A test must not:

- make no assertion at all;
- end on an action (a click, a fill, a navigation, a microflow run) with no assertion after it; a final
  sign-out or close is cleanup;
- accept either of two messages with `expect(a.or(b))`: neither rule is then shown alone;
- wait a fixed time (`waitForTimeout`) and then assert only absence (`not.`, `toHaveCount(0)`,
  `toBeHidden`) with no positive assertion in that state: an empty or still-loading page passes it;
- wrap an `expect` in `.catch(...)`: it can never fail;
- assert the absence of `.mx-name-X` when no page or snippet has a widget named X.

Assert what the state does show, then what it must not show:

```ts
await page.goto(`/p/order/${id}`);
await expect(page.locator('#usernameInput')).toBeVisible();      // the refusal
await expect(page.getByText('Internal note')).toHaveCount(0);
```

