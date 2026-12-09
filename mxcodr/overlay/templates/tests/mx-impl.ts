// The starter test kit's code: what tests/mx.ts exports, with the Mendix fact behind each helper in its comment.
// Specs and tests/helpers.ts import from './mx', never from this file. Never edit it, or tests/mx.ts, to silence a
// check (a leaked session, a failed sign-in): fix the test. Measured on Mendix 11.12 with Atlas 3 and Data Grid 2.
import { test as base, expect, request, Page, Locator, APIRequestContext } from '@playwright/test';
import type { BrowserContext, Request } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

// The app folder: this file lives in <app>/tests/ (Playwright compiles tests as CommonJS, so __dirname is set).
const APP = path.resolve(__dirname, '..');

// Demo-user passwords are not in the model (DESCRIBE DEMO USER masks them): tests/.env or the environment, never in source.
export const env: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  const file = path.join(__dirname, '.env');
  if (fs.existsSync(file)) for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
})();
// The demo users' password: DEMO_PASSWORD from the environment, else from tests/.env.
export const PASSWORD = process.env.DEMO_PASSWORD ?? env.DEMO_PASSWORD ?? '';
// The app's address: APP_URL, else Mendix's default port 8080 (the same value as baseURL in the config).
export const BASE = process.env.APP_URL ?? env.APP_URL ?? 'http://127.0.0.1:8080';

// ---- server data by OQL -----------------------------------------------------------------------

// One app folder holds exactly one .mpr; ./mxcli oql needs it with -p.
function mprFile(): string {
  const mprs = fs.readdirSync(APP).filter(f => f.endsWith('.mpr'));
  if (mprs.length !== 1) throw new Error(`expected one .mpr in ${APP}, found ${mprs.length}`);
  return mprs[0];
}

// An app Studio Pro has open (set up by the mx-codr extension): `./mxcodr-live oql --json` reads Studio Pro's run the
// same way and prints the same rows. The tool is the extension's own copy in the person's user folder, never in the
// app; setup names it in .mxcodr/live-tool.json (ignored by git). It runs on the Node that runs these tests, with no
// shell (also on Windows, where ./mxcodr-live is a .cmd), and without the variables ./mxcodr-live clears. The query
// goes before --json, as its usage has it (`oql "<query>" [--json]`): a live tool older than mx-codr 1.75.2 takes the
// word after --json as that flag's value, so `oql --json "<query>"` reads as no query there.
const LIVE_RECORD = path.join(APP, '.mxcodr', 'live-tool.json');
const LIVE_UNSET = ['NODE_OPTIONS', 'NODE_PATH', 'MXCODR_MXCLI', 'MXCODR_MXCLI_UNPINNED', 'MXCODR_USER_DIR', 'MXCODR_CACHE'];
// The live tool, or undefined in an app without the extension (then ./mxcli oql). A record that names no tool on
// this computer is an error, never ./mxcli: that cannot read Studio Pro's run and would only fail later, less clearly.
function liveTool(): string | undefined {
  if (!fs.existsSync(LIVE_RECORD)) return undefined;
  let tool: unknown;
  try { tool = JSON.parse(fs.readFileSync(LIVE_RECORD, 'utf8')).tool; } catch { tool = undefined; }
  if (typeof tool === 'string' && path.isAbsolute(tool) && path.basename(tool) === 'mxcodr-live.mjs' && fs.existsSync(tool)) return tool;
  throw new Error(`oql: .mxcodr/live-tool.json names no mx-codr live tool on this computer (${String(tool)}); in the mx-codr pane: ⋯ > Setup and agents`);
}

// A Playwright run outside mx-codr's box: the live tool, or ./mxcli oql.
function direct(query: string): string {
  const bin = fs.existsSync(path.join(APP, 'mxcli.exe')) ? './mxcli.exe' : './mxcli';
  const live = liveTool();
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !LIVE_UNSET.includes(k.toUpperCase())));
  return live
    ? execFileSync(process.execPath, ['--no-warnings', live, '--app', APP, 'oql', query, '--json'], { cwd: APP, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    : execFileSync(bin, ['oql', '-p', mprFile(), '--json', query], { cwd: APP, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
}

// Inside `./mxcodr-live tests run` (and the Tests tab, films, tests affected) the tests run in mx-codr's box, which
// reaches neither the live tool's hub nor the runtime's admin port. That run gives the box a narrow channel in three
// variables: the query goes as a file into MXCODR_OQL_ASK (<id>.part, renamed to <id>.json) with the run's key
// MXCODR_OQL_KEY; the run checks it (one select, no ';', size limits, a cap per run), reads this app's runtime the
// way ./mxcodr-live oql does and writes {rows} or {error} as <id>.json into MXCODR_OQL_ANSWER, a folder the box may
// only read. oql() waits for it with a synchronous sleep, so it stays synchronous. Undefined without the channel; a
// channel that fails throws (never the live tool: inside the box that cannot work either).
const CHANNEL_WAIT_MS = 60_000;
let channelSeq = 0;
function channelOql(query: string): string | undefined {
  const ask = process.env.MXCODR_OQL_ASK, answer = process.env.MXCODR_OQL_ANSWER, key = process.env.MXCODR_OQL_KEY;
  if (!ask || !answer || !key) return undefined;
  const id = `${process.pid}-${++channelSeq}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const part = path.join(ask, `${id}.part`);
  fs.writeFileSync(part, JSON.stringify({ key, query }), { flag: 'wx', mode: 0o600 });
  fs.renameSync(part, path.join(ask, `${id}.json`));
  const file = path.join(answer, `${id}.json`);
  const nap = new Int32Array(new SharedArrayBuffer(4));
  const until = Date.now() + CHANNEL_WAIT_MS;
  for (let wait = 2; !fs.existsSync(file); wait = Math.min(wait * 2, 25)) {
    if (Date.now() > until) throw new Error(`oql: the test run did not answer within ${CHANNEL_WAIT_MS / 1000} s`);
    Atomics.wait(nap, 0, 0, wait);
  }
  let got: { rows?: unknown; error?: unknown };
  try { got = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { throw new Error('oql: the test run wrote an answer that is not JSON'); }
  if (typeof got?.error === 'string') throw new Error(`oql: ${got.error}`);
  return JSON.stringify(got?.rows);
}

// `./mxcli oql --json` reads the running app as administrator (it sees every row) through the admin API, and
// prints a JSON array of objects keyed by the column aliases: every value a string ("5", "4200", dates as
// "Sun Oct 18 03:40:33 CEST 2026") except Booleans (true/false, made 'true'/'false' here); a null column is
// left out of its object. Put every column a test needs in one query: one server read per test.
export function oql(query: string): Record<string, string>[] {
  // the run's channel first (inside mx-codr's box); else the live tool (an app Studio Pro has open); else ./mxcli
  let out: string;
  try { out = channelOql(query) ?? direct(query); } catch (e) { throw withSystemAttributeHint(e); }
  let data: unknown; // stdout holds only the JSON; the row count goes to stderr
  try { data = JSON.parse(out); } catch { throw new Error(`oql: not JSON: ${out.slice(0, 200)}`); }
  if (!Array.isArray(data)) throw new Error(`oql: expected a JSON array of rows, got: ${out.slice(0, 200)}`);
  return data.map(row => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error(`oql: expected rows as objects, got: ${out.slice(0, 200)}`);
    return Object.fromEntries(Object.entries(row as Record<string, unknown>).map(([k, v]) => [k, v == null ? '' : String(v)]));
  });
}

// A persistent entity stores createdDate, changedDate, owner and changedBy only when its system attribute is on
// (in MDL an attribute of type autocreateddate, autochangeddate, autoowner or autochangedby); without it OQL says
// "Can't find attribute with name 'createdDate' in entity 'M.E' ..." (seen in four Qwen 4 sessions, 2026-12-04/05,
// each querying the newest game by createdDate). The thrown error then says so, and what to query by instead.
const SYSTEM_ATTRIBUTES: Record<string, string> = { createddate: 'autocreateddate', changeddate: 'autochangeddate', owner: 'autoowner', changedby: 'autochangedby' };
function withSystemAttributeHint(e: unknown): unknown {
  const message = String((e as Error)?.message ?? e);
  const m = /Can't find attribute with name '(createdDate|changedDate|owner|changedBy)' in entity '([^']+)'/i.exec(message);
  if (!m) return e;
  const type = SYSTEM_ATTRIBUTES[m[1].toLowerCase()];
  const hint = ` ${m[2]} stores no ${m[1]}: Mendix keeps it only when the entity's system attribute is enabled `
    + `(in MDL an attribute of type ${type}). Query the object by its id instead (e.g. the id the page call or `
    + `captureOperation used), or add the attribute.`;
  if (e instanceof Error) { e.message += hint; return e; }
  return new Error(message + hint);
}

// Sessions alive on the server, stale ones included (System.Session: ID, SessionId, LastActive, createdDate in
// lower case; its user by s/System.Session_User). The trial runtime allows six, then a sign-in fails.
export function sessionsLeft(): number {
  const [row] = oql('select count(s.ID) as N from System.Session as s');
  return Number(row?.N ?? Object.values(row ?? {})[0] ?? NaN);
}

type SessionRow = { id: string; user: string };

// Each live session's ID and its user's name ('' for a session without a user), in one read.
function sessionRows(): SessionRow[] {
  return oql('select s.ID as ID, u.Name as UserName from System.Session as s left join s/System.Session_User/System.User as u')
    .map(r => ({ id: r.ID, user: r.UserName ?? '' }));
}

// A guest session: one nobody signed in to. An app that lets anonymous users in (project security off, or a guest
// role) gives it a user named Anonymous_<uuid> (measured on Mendix 11.12.1); no user at all counts as a guest too.
function isGuest(row: SessionRow): boolean {
  return row.user === '' || /^Anonymous_[0-9a-f-]+$/i.test(row.user);
}

// ---- the per-test session check ------------------------------------------------------------------

// The sessions seen after the last test, kept as the next test's "before" while the next test is in the same
// file and describe block (no beforeAll ran in between). A failed test restarts the worker, which resets it.
let lastSeen: { scope: string; ids: Set<string> } | undefined;
let checkOff = false;
// The running test's check: its "before", and the sessions its browser context's teardown counted "after".
let pending: { title: string; before: Set<string>; after?: SessionRow[] } | undefined;

// Runs when the test's browser context closes, while its pages are still open: one read of the sessions. When the
// test's extra sessions are all guest sessions, it signs out every open page that is not on about:blank,
// or with no such page logs out the context's cookie, then reads again. Signed-in sessions are never ended here.
async function countAfter(context: BrowserContext, check: { title: string; before: Set<string> }): Promise<SessionRow[]> {
  const after = sessionRows();
  const extra = after.filter(r => !check.before.has(r.id));
  if (extra.length === 0 || !extra.every(isGuest)) return after;
  let pages = 0;
  for (const page of context.pages()) {
    if (page.url() === 'about:blank') continue; // no app runs there; signOut would wait 20 s for one
    pages++;
    await signOut(page).catch(() => undefined); // the second read is the verdict
  }
  if (pages === 0) { // never on a cookie a page signed out: reading its token could open a new guest session
    const token = await readToken(context.request);
    if (token) await postLogout(context.request, token).catch(() => undefined);
  }
  const now = sessionRows();
  const ended = extra.filter(r => !now.some(n => n.id === r.id)).length;
  if (ended > 0) console.log(`"${check.title}": the kit ended ${ended} guest session(s) the test left (no sign-in)`);
  return now;
}

// `test` and `expect` for specs: @playwright/test's own, plus an automatic check that fails a test which leaves a
// session alive, naming the test and the users of its extra sessions. A signed-in user's session must be ended by
// the test (signOut in test.afterEach, which runs before this check); guest sessions are ended by the kit when the
// test's own browser context closes. The sessionCheck fixture has no dependencies, so it does not create a page or
// a context: Playwright sets it up first and tears it down last, after the context has closed. The kit's `context`
// fixture wraps Playwright's, so it exists only when the test, a hook or `page` uses it, and its teardown runs while
// the pages are open. Cost: one oql read per test (two for the first test of a block), one more when guest sessions
// were found. When oql cannot read the app the check is off for the run, and mx.teardown.ts still counts.
export const test = base.extend<{ sessionCheck: void }>({
  sessionCheck: [async ({}, use, testInfo) => {
    const scope = testInfo.titlePath.slice(0, -1).join(' > ');
    let before = lastSeen?.scope === scope ? lastSeen.ids : undefined;
    lastSeen = undefined;
    if (!before && !checkOff) {
      try { before = new Set(sessionRows().map(r => r.id)); } catch (e) {
        checkOff = true;
        console.log(`per-test session check off: oql failed (${(e as Error).message.split('\n')[0]})`);
      }
    }
    pending = before && !checkOff ? { title: testInfo.title, before } : undefined;
    await use();
    const counted = pending?.after;
    pending = undefined;
    if (!before || checkOff) return;
    let after: SessionRow[];
    if (counted) after = counted;
    else try { after = sessionRows(); } catch { return; }
    const extra = after.filter(r => !before.has(r.id));
    if (extra.length === 0) { lastSeen = { scope, ids: new Set(after.map(r => r.id)) }; return; }
    const users = extra.map(r => r.user || '(anonymous)').join(', ');
    if (extra.every(isGuest)) {
      throw new Error(`"${testInfo.title}" left ${extra.length} guest session(s) alive on the server (no sign-in), user(s): ${users}, `
        + 'and the kit could not end them. Add test.afterEach(async ({ page }) => signOut(page)); and call signOut(p) for '
        + 'every page the test opened in a browser context of its own; never silence this check, fix the test.');
    }
    throw new Error(`"${testInfo.title}" left ${extra.length} session(s) alive on the server, user(s): ${users}. `
      + 'End a browser session with signOut(page) in test.afterEach; never silence this check, fix the test.');
  }, { auto: true }],
  context: async ({ context }, use) => {
    await use(context);
    const check = pending;
    if (!check || checkOff) return;
    try { check.after = await countAfter(context, check); } catch { /* the check reads again */ }
  },
});
// Playwright's expect, so a spec takes both from one import.
export { expect };

// ---- sign in and out ---------------------------------------------------------------------------

const csrf = new WeakMap<Page, string>();
const signedOut = new WeakSet<Page>();

// The CSRF token of the session a request context's cookies carry: POST /xas/ {action:'get_session_data'} answers
// it as csrftoken (to verify). Undefined when there is no session cookie (XASSESSIONID) or no token in the answer.
async function readToken(req: APIRequestContext): Promise<string | undefined> {
  const { cookies } = await req.storageState();
  if (!cookies.some(c => c.name === 'XASSESSIONID')) return undefined;
  const res = await req.post('/xas/', { headers: { 'content-type': 'application/json' }, data: { action: 'get_session_data', params: {} } }).catch(() => undefined);
  const body = await res?.json().catch(() => undefined);
  return typeof body?.csrftoken === 'string' && body.csrftoken ? body.csrftoken : undefined;
}

// POST /xas/ {action:'logout', params:{}} with the X-Csrf-Token header deletes the session (measured); without the
// header it answers 200 {} and the session stays, without params it answers 560. So a 200 proves nothing: the
// per-test check counts the sessions.
async function postLogout(req: APIRequestContext, token: string) {
  await req.post('/xas/', { headers: { 'x-csrf-token': token, 'content-type': 'application/json' }, data: { action: 'logout', params: {} } });
}

// The login page has #usernameInput, #passwordInput and #loginButton; after sign-in the session's CSRF token
// is mx.session.getConfig('csrftoken'), kept here so signOut can end a session whose page lost window.mx.
// `homeMarker` is a selector only that role's home page shows. At the session limit the page stays on the login
// form and shows "Sign in failed." (the runtime logs "Maximum number of sessions exceeded"); a warm sign-in
// takes about 1 s, so both outcomes are awaited for 20 s and a failure names the sessions alive.
export async function signIn(page: Page, user: string, homeMarker: string, password: string = PASSWORD) {
  // a second signIn on a page still signed in would replace the session cookie and orphan the first session
  if (csrf.has(page)) await signOut(page);
  const started = Date.now();
  await page.goto('/login.html');
  await page.locator('#usernameInput').fill(user);
  await page.locator('#passwordInput').fill(password);
  await page.locator('#loginButton').click();
  const home = page.locator(homeMarker).first();
  const failed = page.getByText('Sign in failed').first();
  await expect(home.or(failed)).toBeVisible({ timeout: 20_000 }).catch(() => undefined);
  if (!(await home.isVisible())) {
    const refused = await failed.isVisible();
    let alive = 'an unknown number of';
    try { alive = String(sessionsLeft()); } catch { /* oql failed: the count stays unknown */ }
    const cause = alive !== '0' && alive !== 'an unknown number of'
      ? `a test leaked its session (signOut in test.afterEach; restart the runtime with ./mxcli run restart -p ${mprFile()})`
      : refused ? 'not a leak: check the user name and its password, and that project security is not Off (with security '
        + 'Off the runtime makes no demo users, so every sign-in fails as an unknown user)'
        : `not a leak: check the home marker ${homeMarker}`;
    throw new Error(`sign-in as ${user} ${refused ? 'failed ("Sign in failed.")' : 'did not complete in 20 s'}; ${alive} sessions alive on the server: ${cause}`);
  }
  const took = Date.now() - started;
  if (took > 5_000) console.log(`signIn took ${took} ms (${user})`);
  csrf.set(page, await page.evaluate(() => (window as any).mx.session.getConfig('csrftoken')));
  signedOut.delete(page);
}

// Clearing cookies or closing the page or its context leaves the session alive on the server. signOut ends it with
// POST /xas/ {action:'logout'} and the session's CSRF token: window.mx's own when the page shows the app, else the one
// kept at sign-in (a page the role may not open shows the login form, login.html?messageCode=403#/<page>, with no
// window.mx while the session lives on), else one read for the page's cookies. It leaves the app for about:blank
// first: mx.logout() ends the session but reloads the app, and an app that lets anonymous users in (project security
// off, or a guest role) starts a new anonymous session at once (measured on Mendix 11.12: every test left one).
// It returns quietly only when the page has no session cookie or this helper signed it out and no app page opened
// since, and otherwise throws, naming the page. Call it in test.afterEach, and before a second signIn in the same test.
// In a film (tests/film.mjs, the pane's Tests tab: they set MXCODR_FILM_HOLD_MS) the screen stays that long on the
// film before signOut leaves it, unless the film already held it at the end of the test; a normal run never waits.
export async function signOut(page: Page) {
  const kept = csrf.get(page);
  csrf.delete(page);
  const hasCookie = async () => (await page.request.storageState()).cookies.some(c => c.name === 'XASSESSIONID');
  if (!kept && !(await hasCookie())) return; // never signed in (or the cookie is gone): nothing this page can end
  if (!kept && signedOut.has(page) && page.url() === 'about:blank') return; // signed out here, no app page since
  const loginForm = page.locator('#usernameInput');
  await Promise.race([
    loginForm.waitFor({ timeout: 20_000 }),
    page.waitForFunction(() => typeof (window as any).mx?.logout === 'function', undefined, { timeout: 20_000 }),
  ]).catch(() => undefined);
  // window.mx can be there before its session is (getConfig throws "Session is not available" then)
  const mxToken = await page.evaluate(() => {
    try { return (window as any).mx?.session?.getConfig('csrftoken') || undefined; } catch { return undefined; }
  }).catch(() => undefined);
  const token = mxToken ?? kept ?? await readToken(page.request);
  if (!token) throw new Error(`signOut: could not end the session of the page at ${page.url()}: no window.mx and no CSRF token to log out with`);
  await filmHold(page);
  await page.goto('about:blank'); // the app's client stops here: nothing reloads and opens another session
  await postLogout(page.request, token);
  signedOut.add(page);
}

// The film's hold before a sign-out leaves the screen: the pages the film held at their test's end are in the same
// set its wrapper keeps (a page there, or one on about:blank, is not held again). A plain timer: no step in the report.
async function filmHold(page: Page) {
  const ms = Number(process.env.MXCODR_FILM_HOLD_MS) || 0;
  if (ms <= 0) return;
  const held: WeakSet<Page> | undefined = (globalThis as any)[Symbol.for('mxcodr.film.held')];
  if (held?.has(page) || page.url() === 'about:blank') return;
  await new Promise(resolve => setTimeout(resolve, ms));
}

// Published REST and OData services take Basic authentication with the user's name and password. Such a call
// creates no session on the server and sets no cookie (measured on Mendix 11.12, 401s included), so a context
// needs only dispose() and the session checks have nothing to ignore.
export async function apiContext(user: string, password: string = PASSWORD): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: BASE,
    extraHTTPHeaders: { Authorization: 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64') },
  });
}

// A value no seeded row can carry, so a test filters, opens and asserts on exactly its own record.
export function marker(prefix = 'MARK'): string {
  return `${prefix}-${Date.now()}`;
}

// ---- widgets ------------------------------------------------------------------------------------

// Data Grid 2: rows are [role=row] (the header row too, so filter by text); `grid` is the widget name.
export function rowOf(page: Page, grid: string, text: string | RegExp): Locator {
  return page.locator(`.mx-name-${grid} [role=row]`).filter({ hasText: text }).first();
}

// Data Grid 2: cells are [role=gridcell]; n counts from 0 and skips no hidden column.
export function cell(row: Locator, n: number): Locator {
  return row.locator('[role=gridcell]').nth(n);
}

// A Data Grid 2 text filter applies on Enter, and the grid first shows its unfiltered first page: wait for a
// row with the text before using it.
export async function filterGrid(page: Page, filterWidget: string, text: string) {
  const input = page.locator(`.mx-name-${filterWidget} input`).first();
  await input.fill(text);
  await input.press('Enter');
  await expect(page.locator('[role=row]').filter({ hasText: text }).first()).toBeVisible();
}

// The Combobox menu is lazy: click input.widget-combobox-input and type, then click the .widget-combobox-menu li.
export async function pickCombo(page: Page, widget: string, option: string | RegExp) {
  const root = page.locator(`.mx-name-${widget}`);
  const input = root.locator('input.widget-combobox-input');
  await input.click();
  if (typeof option === 'string') await input.fill(option);
  await root.locator('.widget-combobox-menu li').filter({ hasText: option }).first().click();
}

// Mendix commits an input on blur: fill, then Tab, or a click on Save straight after can save the old value.
export async function fillInput(page: Page, widget: string, value: string) {
  const el = page.locator(`.mx-name-${widget} input, .mx-name-${widget} textarea`).first();
  await el.fill(value);
  await el.press('Tab');
}

// A message dialog is .mx-dialog with its text in .mx-dialog-body (the newest is the last); an error dialog
// also has the class mx-dialog-error. A validation message under a field is not a dialog.
export async function dialogText(page: Page): Promise<string> {
  const body = page.locator('.mx-dialog .mx-dialog-body').last();
  await body.waitFor();
  return (await body.innerText()).trim();
}

// The dialog's buttons are .mx-dialog-footer .btn; the first one closes a message dialog.
export async function dismissDialog(page: Page) {
  await page.locator('.mx-dialog .mx-dialog-footer .btn').first().click();
}

// The navigation menu's items are .mx-navigationtree a (seen on Atlas_Default).
export async function menuItems(page: Page): Promise<string[]> {
  const items = await page.locator('.mx-navigationtree a').allInnerTexts();
  return items.map(t => t.trim()).filter(t => t.length > 0);
}

type MenuState = { text: string; clickable: boolean };
const MENU_ITEMS = '[role=menuitem], .mx-navigationtree a, .mx-menubar a, .mx-navbar a';

// A menu item by its caption, clicked where a person sees it. Atlas pages often hold two copies of the menu: a top bar
// ([role=menuitem]) and a sidebar navigation tree (.mx-navigationtree a, also role=menuitem) that is off-canvas until
// its toggle opens it. Playwright calls that off-canvas copy visible, and a click on it waits until it times out
// ("element is outside of the viewport", "<div class=\"mx-placeholder\"> ... intercepts pointer events"; seen
// 2026-12-05 with Atlas_TopBar, Mendix 11.17). So the item clicked is the first one with exactly that text whose centre
// is inside the window and is the element the pointer would hit there. Then clickAndSettle (until, timeout as there).
export async function openMenuItem(page: Page, caption: string, options: SettleOptions = {}) {
  const timeout = options.timeout ?? 15_000;
  const deadline = Date.now() + timeout;
  const want = caption.replace(/\s+/g, ' ').trim();
  const items = page.locator(MENU_ITEMS);
  let states: MenuState[] = [];
  for (;;) {
    states = await items.evaluateAll((els: Element[]) => els.map(el => {
      const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const inside = r.width > 0 && r.height > 0 && x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight;
      const hit = inside ? document.elementFromPoint(x, y) : null;
      return { text, clickable: !!hit && (hit === el || el.contains(hit)) };
    })).catch(() => [] as MenuState[]);
    const i = states.findIndex(s => s.text === want && s.clickable);
    if (i >= 0) {
      await clickAndSettle(page, items.nth(i), { until: options.until, timeout: Math.max(1, deadline - Date.now()) });
      return;
    }
    if (Date.now() > deadline) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  const seen = [...new Set(states.filter(s => s.clickable && s.text).map(s => s.text))];
  const hidden = states.filter(s => s.text === want).length;
  throw new Error(`openMenuItem: no menu item "${want}" a person can click within ${timeout / 1000} s`
    + (hidden ? ` (${hidden} with that text, none in view: a hidden sidebar copy, or a sub-menu not opened)` : '')
    + `; the menu items in view: ${seen.length ? seen.map(t => `"${t}"`).join(', ') : 'none'}`);
}

// ---- a page by its URL ------------------------------------------------------------------------------

// Only a page with a URL (create page ... (Url: 'x')) opens at /p/x. A page without one, or a wrong path, shows the
// role's home page with no error (an unknown URL while signed in, measured on 11.12), and the test then checks the
// wrong page (seen 2026-12-04: two test runs lost). Whether Mendix rewrites the address bar then is not measured, so
// the proof is `expect`, a selector or locator only the wanted page shows, visible within the timeout (15 s); else
// it throws, naming the path and the address the browser is at. The login form instead (not signed in, or a role the
// page refuses) is named as that. Specs use it instead of page.goto for a page they expect to open; a refusal test,
// which expects the login form, keeps page.goto.
export async function openPage(page: Page, urlPath: string, options: { expect: string | Locator; timeout?: number }) {
  const timeout = options.timeout ?? 15_000;
  const marker = typeof options.expect === 'string' ? page.locator(options.expect).first() : options.expect;
  await page.goto(urlPath);
  const shown = await marker.waitFor({ state: 'visible', timeout }).then(() => true, () => false);
  if (shown) return;
  const at = page.url();
  if (await page.locator('#usernameInput').first().isVisible().catch(() => false)) {
    throw new Error(`openPage: ${urlPath} shows the login form (at ${at}): sign in first, or this role may not open the page`);
  }
  throw new Error(`openPage: ${urlPath} did not show ${String(options.expect)} within ${timeout / 1000} s; the browser is at ${at}. `
    + `This page has no URL (or it is not ${urlPath}): open it the way a person does, from the menu or a button`);
}

// ---- a click, and Mendix done with it --------------------------------------------------------------

const QUIET_MS = 300;
const PROGRESS = '.mx-progress, .mx-progress-indicator';
type SettleOptions = { until?: Locator | (() => boolean | Promise<boolean>); timeout?: number };

// A click resolves when the browser has dispatched it, not when Mendix is done: the microflow behind a button runs as
// a POST to /xas/, often a tick after the click and sometimes followed by a second one (a refresh, the next page's
// data), and an assertion in between reads the old page, or clicks it while it reloads (seen 2026-12-04: a reset
// that had not committed yet, a "copy" asserted before its microflow ran). Settled means: no /xas/ request in flight,
// no progress indicator shown (.mx-progress, .mx-progress-indicator: the selectors v1's helpers waited on; not
// measured on 11.12), both for QUIET_MS in a row, and then `until` met. `until` is the real guarantee: the state the
// click must lead to (a locator that becomes visible, or a function that returns true). Bounded by `timeout`; the
// error names what was still pending.
export async function clickAndSettle(page: Page, target: Locator, options: SettleOptions = {}) {
  const timeout = options.timeout ?? 15_000;
  const deadline = Date.now() + timeout;
  const inFlight = new Set<Request>();
  let last = Date.now();
  const started = (r: Request) => { if (r.url().includes('/xas/')) { inFlight.add(r); last = Date.now(); } };
  const ended = (r: Request) => { if (inFlight.delete(r)) last = Date.now(); };
  page.on('request', started);
  page.on('requestfinished', ended);
  page.on('requestfailed', ended);
  const nap = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  const fail = (what: string) => new Error(`clickAndSettle: after the click on ${String(target)}, ${what} within ${timeout / 1000} s`);
  try {
    await target.click({ timeout: Math.max(1, deadline - Date.now()) });
    last = Date.now();
    for (;;) {
      const busy = await page.locator(PROGRESS).first().isVisible().catch(() => false);
      if (busy) last = Date.now();
      if (inFlight.size === 0 && !busy && Date.now() - last >= QUIET_MS) break;
      if ((inFlight.size || busy) && Date.now() > deadline) {
        const urls = [...inFlight].map(r => `${r.method()} ${new URL(r.url()).pathname}`).join(', ');
        throw fail(inFlight.size ? `${inFlight.size} /xas/ request(s) still in flight (${urls})` : `the progress indicator (${PROGRESS}) still shown`);
      }
      await nap(50);
    }
    const until = options.until;
    if (until === undefined) return;
    if (typeof until === 'function') {
      while (!(await until())) {
        if (Date.now() > deadline) throw fail('the until condition still false');
        await nap(50);
      }
      return;
    }
    await until.waitFor({ state: 'visible', timeout: Math.max(1, deadline - Date.now()) })
      .catch((e: Error) => { throw fail(`${String(until)} not visible (${String(e?.message ?? e).split('\n')[0]})`); });
  } finally {
    page.off('request', started);
    page.off('requestfinished', ended);
    page.off('requestfailed', ended);
  }
}

// ---- calls the client makes, recorded and forged ---------------------------------------------------

// A recorded button call: the operation's id and its parameters ({ <parameter>: { guid } } names an object by its id).
export type Operation = { operationId: string; params: Record<string, unknown> };

// A button that runs a microflow POSTs to /xas/ with action 'runtimeOperation', an operationId and params,
// never the microflow's name. Page loads send runtimeOperation too; only a button's call carries
// validationGuids. Runs `trigger` (a real click) and returns the last such call.
export async function captureOperation(page: Page, trigger: () => Promise<void>): Promise<Operation> {
  const seen: Operation[] = [];
  const onRequest = (r: { url(): string; method(): string; postData(): string | null }) => {
    if (!r.url().includes('/xas/') || r.method() !== 'POST') return;
    try {
      const body = JSON.parse(r.postData() ?? '{}');
      if (body.action === 'runtimeOperation' && body.validationGuids !== undefined) seen.push({ operationId: body.operationId, params: body.params });
    } catch { /* not JSON */ }
  };
  page.on('request', onRequest);
  try {
    await trigger();
    await expect.poll(() => seen.length, { timeout: 15_000 }).toBeGreaterThan(0);
  } finally {
    page.off('request', onRequest);
  }
  return seen[seen.length - 1];
}

// Replays an operation as the user signed in on `page`, with the session's CSRF token. A refusal is HTTP 560
// with 'failed for security reasons' in the body; 560 without it is a crash or the session limit; 200 is the
// flow's own answer. `params` replaces the recorded ones (another object: { <parameter>: { guid } }).
export async function forgeOperation(page: Page, op: Operation, params?: Record<string, unknown>) {
  return page.evaluate(async ({ operationId, params }) => {
    const res = await fetch('/xas/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'x-csrf-token': (window as any).mx.session.getConfig('csrftoken') },
      body: JSON.stringify({ action: 'runtimeOperation', operationId, params, validationGuids: [], changes: {}, objects: [] }),
    });
    return { status: res.status, body: (await res.text()).slice(0, 2000) };
  }, { operationId: op.operationId, params: params ?? op.params });
}

// Strict mode disables mx.data.get (NotAllowedInStrictModeError); a hand-made read by id is retrieve_by_ids
// over /xas/. An attribute the role may not read is omitted from the answer, not sent empty.
export async function retrieveByIds(page: Page, ids: string[], attributes: string[]) {
  return page.evaluate(async ({ ids, attributes }) => {
    const schema = { attributes: Object.fromEntries(attributes.map(a => [a, {}])) };
    const res = await fetch('/xas/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'x-csrf-token': (window as any).mx.session.getConfig('csrftoken') },
      body: JSON.stringify({ action: 'retrieve_by_ids', params: { ids, schema } }),
    });
    return { status: res.status, body: await res.text() };
  }, { ids, attributes });
}
