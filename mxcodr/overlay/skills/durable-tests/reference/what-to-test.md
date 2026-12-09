# What deserves a test, and proving a refusal

The durable-tests skill lists these in short; here is each case in full, with its examples.

## What deserves a test

When the app has one of these, test it this way. Each line is a test or a few, not a page visit.

- **A role.** Signed in as each role a demo user holds, assert something only it sees (its home, its
  menu, a value).
- **A main flow per role.** Besides the journey test, walk the screens from the start to the result, click the button that does
  the work, and assert what the user sees and the row in the data.
- **A rule** (a limit, a status order, a required field, an owner check): both sides, the allowed case
  as the permitted role and the refused case (next section).
- **A row-scoped entity** (read access constrained to the current user, or a path to it). As each role
  it is scoped for, on a data widget of that entity (grid, list view, gallery), assert that its own row
  is shown and that another user's row is not:

  ```ts
  await expect(page.locator('.mx-name-MyOrders_OrderGrid')).toContainText(ownNumber);
  await expect(page.locator('.mx-name-MyOrders_OrderGrid')).not.toContainText(foreignNumber);
  ```

  An OQL query cannot prove isolation: it reads as administrator and sees every row.
- **A workflow user task.** Per outcome (approve, reject ...): start it as one person, choose the
  outcome as the person the task targets, assert what the first now sees; and one test where a user
  the task does not target is refused.
- **A published REST or OData service.** Each operation called with `request` as a user who may, the
  answer asserted (status and content), and once without credentials, asserted refused (401 or 403).
- **A delete with a non-default behaviour.** Cascade: delete through the app, then count the other
  entity's rows by OQL and assert they are gone. Prevent: delete a row that still has references and
  assert the message the app shows, and that the row is still there.
- **An upload.** On the page that holds the file or image entity, `setInputFiles` on
  `.mx-name-<uploader> input[type=file]` with a fixture under `tests/fixtures/`, save, then a positive
  assertion: the stored name shown, the image visible, the row in the data.
- **A message the app can show** (a notice, a validation error, a refusal): walk the path that shows it
  and assert four words of it in a row, or all of a shorter one.
- **A computed value, a total, an order, a format.** Assert the request's own number, caption, order
  or format as a literal, never a value read back from the app's data: "6 bars" checked against the
  rows the page happens to have passes on any page. Seed the data so the literal can be met. A control
  the request calls disabled is asserted disabled, not absent.
- **Startup and seeding.** A change to the after-startup microflow: restart the runtime and assert it
  came back. Anything that creates if missing: run it twice, assert the second run changed nothing.

## Proving a refusal

Attempt the forbidden action as the role that must not do it, and assert that the server refuses.
Test the allowed side as the permitted role in the same file. From cheapest to dearest:

1. **A URL.** Open the page's URL as the wrong role. Mendix answers a page the user may not open with
   the login page; assert that (`#usernameInput` visible) and that the page's content is not shown.
2. **An API request.** A REST or OData call as the wrong role or without credentials, asserted 401 or
   403, and the data unchanged.
3. **A microflow.** A hidden button proves nothing by itself; the server must refuse the call too. As
   the permitted role (where the button is offered), `const op = await captureOperation(page, () =>
   button.click())` records the `runtimeOperation` POST to `/xas/`; sign in as the refused role,
   `forgeOperation(page, op)`, and assert 560 with `failed for security reasons` in the body (560 alone is
   also a crash or the session limit), that nothing changed (OQL), and the same call as the permitted role
   answering 200 (an unknown operation id gets the same security answer). A flow that refuses by its own
   logic answers 200; skill `app-security` has the table of answers (its `reference/secrets-and-proof.md`).

Some refusals cannot be forged: a flow granted only to a scoped role, on an object that role can never
read, has no object to pass. The isolation test is the proof there.

Never add a button, widen access or lower security so a test can see a message: the stronger test is the
button absent plus the server refusing the call.


## What the skill is about, and microflow tests

This skill is about what to test and how to keep it. The browser vocabulary is in mxcli's `test-app`
skill, data checks by OQL in `verify-with-oql`, and logic tests in `test-microflows`.

Optional, never mandatory. Use them only for logic no screen reaches (a calculation called by a
scheduled event, an import). mxcli's `test-microflows` has the format. A behaviour a user sees is
tested in the browser. A native page is the exception: no browser opens it, so a requirement only the
phone shows is tested on the server side (data, access, the microflows behind it), and the summary says
the native screens were not browser-tested; the `native-mobile` skill says how. Web pages of the same app
keep their browser tests.

## Microflow tests

Optional, never mandatory: only for logic no screen reaches (a calculation a scheduled event calls, an
import); mxcli's `test-microflows` has the format. A native page is tested on the server side and the
summary says so (the `native-mobile` skill); web pages keep their browser tests.
