# Running the app while you test

Moved here from the durable-tests skill (2026-12-04): how to boot the app and wait for a change, how long a test
run may take, and why sessions leak. The skill keeps the rules; this is the how and the why.

## Boot and apply a change

Boot the app: `./mxcli run --local` (`./mxcli run status`, `./mxcli run stop`). After a change,
`./mxcli exec x.mdl -p App.mpr && ./mxcli run wait -p App.mpr` returns when the change is applied
(exit 0) or the build failed (exit 1); entity and association changes make it restart the runtime
itself. No `sleep` after it, and none after `./mxcli run restart -p App.mpr` either: `./mxcli run wait
-p App.mpr` after it is enough.

Since mxcli 0.29 `docker check` checks the project as stored: a CE0463 "stale widget definition" is fixed
with `./mxcli fix widgets -p App.mpr` and then checked again; never use `--update-widgets` to decide it builds.

## A timeout longer than the run

**Give the command that runs tests a timeout longer than the run.** A 60-test suite takes about 3 min;
an agent's shell tool often stops waiting at 120 s and moves the command to the background, where its
output is lost. macOS has no `timeout` command; set the tool's own timeout instead.

## Sessions: the two traps

Two traps leak sessions, and the kit's pair covers both: clearing cookies or closing the page leaves the
session alive on the server, and a page the role may not open shows the login form while the session
lives on. Past six sessions a sign-in fails, which reads as a broken feature. The per-test check names
the test that leaked; fix it. An app without sign-in (security off, or a guest role) opens a guest session
for every page: the kit ends those itself when the test's browser context closes and logs one line, so a
spec that never signs in needs no `signOut`. Only a guest session it cannot end (a context the test made
itself) fails the test, and the message gives the line to add. If the limit is hit, run `./mxcli run restart -p App.mpr` and then
`./mxcli run wait -p App.mpr`.

## The starter kit

- `tests/` holds the starter kit the installer put there: `mx.ts` (the helpers), its code in `mx-impl.ts`,
  `mx.teardown.ts` and `playwright.config.ts` (`workers: 1`, `fullyParallel: false`: one runtime, one
  database, a trial licence of six sessions; `baseURL` from `APP_URL`, so every `page.goto` is relative,
  `/p/orders`). If it is missing, write the same yourself.

## Demo users' passwords

- Passwords of demo users are not in the model (`DESCRIBE DEMO USER` masks them); put them in
  `tests/.env` as `DEMO_PASSWORD=...` (the kit reads it), never in a spec.
