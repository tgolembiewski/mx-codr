# Security level, roles, linked data and server rules, in full

The app-security skill states these rules in short; here they are with their reasons and examples.

## Security on is the whole login

When the app has users who sign in, you need no login page of your own: with security on, the runtime
serves its own sign-in page. Set it in the first script, before the first page or rule:

```sql
mdl 1;
alter app security ( SecurityLevel: production, StrictMode: true, EnableDemoUsers: true );
```

- **Production, not Prototype.** At Prototype level Mendix ignores the XPath on access rules, so a
  test goes green on an app that shows everyone's data. Build at Production from the start; every
  entity a page reads then needs a rule for that page's role, or the page comes up empty, which you
  notice at once instead of at go-live.
- **Lint for what a role cannot read.** `./mxcli lint -p App.mpr` reports it before a test or a build
  does; fix every SEC010 (a list renders empty for the role), SEC011 (a data source XPath crosses an
  association the role may not read: the page opens to an error dialog, while `mx check` and the build
  stay clean), SEC012 (a page the role can reach shows a member it may not read: CE2729) and SEC013
  (the level is Off, or Prototype with XPath on access rules, so the runtime ignores rules you wrote: a new app
  ships Off; the `alter app security` line above fixes it).
- **Strict mode on.** Without it a user can read and change data through the browser in ways no page
  offers. One exception: in an app with an offline profile on Mendix before 11.12.5, strict mode
  breaks every client commit of a synced object; there leave it off and say so in your report.
- The setting is a requirement like any other, so keep a check of it: read it back with
  `./mxcli -p App.mpr -c "show project security"` and assert the level and strict mode, or prove it
  in the browser (a forged request for a field the role may not read comes back empty or refused).
- An app with no users at all (a public kiosk, a pure API) is the one case for leaving security off
  (lint SEC013 then stays; say why in your report).

## Roles and demo users

When you create a user role for people who sign in, include `Administration.User` and `System.User`
beside your own module role, so the person can sign in and manage their own account:

```sql
mdl 1;
create module role Sales.Customer;
create user role Customer ( ModuleRoles: (Sales.Customer, Administration.User, System.User) );
create demo user 'demo_customer' ( Password: 'Customer1234!', Entity: Administration.Account, UserRoles: (Customer) );
```

- **One demo user per role you sign in as.** Demo users are the seeded logins: how the person tries
  each role and how your tests sign in. Give each a password the password policy accepts (letters,
  digits, a symbol, 12 characters is safe). They sit beside real accounts; a request for "real
  sign-in" means real accounts as well, never demo users removed. Switching them off is the person's
  step before go-live, not yours.
- **Keep the passwords out of the tests' source.** Read them from an env file your Playwright config
  loads, and leave that file out of git if the request asks for it.
- **The password policy** (length, digit, mixed case, symbol) is set in Studio Pro under App
  Security; mxcli cannot set it. When the request asks for a strong policy, say in your report that
  this is a step for the person, and test what you can (a weak password refused at sign-up or reset).
- Accounts are managed with the Administration module's own pages; a change to them goes in an
  `AdministrationExt` module (skill `module-structure`).

## Your data, linked to the account

When a role may see only its own rows, link your own entity to `Administration.Account` and constrain
your rule on that link.

- **Never grant your own module roles on `Administration.*` entities** (Studio Pro reports CE0007),
  and `grant ... on System.User` is refused at `exec`. mxcli's `manage-security`, section "The
  System-module ceiling", explains why a list over `System.User` shows blank names.
- **Never extend `System.User` or `Administration.Account`** with business data. Keep it in your own
  entity (Customer, Employee) with a one-to-one link to the account.
- **The link crosses modules, so delete it with `on delete set null`.** A restrict rule on that link
  stops the runtime at startup.
- **Constrain the rule on the link, with full names and the token quoted.** `CurrentUser()` and
  `$currentUser` fail the build with CE0161; `mxcli check` refuses `$currentUser` but passes `CurrentUser()`.

```sql
mdl 1;
create association Sales.Customer_Account from Sales.Customer to Administration.Account type reference on delete set null;
grant read *, write * on entity Sales.Order to Sales.Customer where [Sales.Order_Customer/Sales.Customer/Sales.Customer_Account = '[%CurrentUser%]'];
```

## Rules that hold on the server

What a page shows is not security; the access rule is. When you write a rule, write it for what the
role may do anywhere, not for what one page offers.

- **A page that shows a user only their own rows** (`[%CurrentUser%]` in its XPath) needs the same
  constraint on the role's access rule. Rules add up: a second, constrained rule beside an open one
  changes nothing, so change the open one. Not needed when the role legitimately has another page that
  lists every row.
- **A data source microflow skips entity access**, so its retrieve returns every row. When the page's
  role may see only some rows, constrain the retrieve itself to the user. The runtime still blanks the
  members the role may not read when the objects reach the browser (mxcli's `manage-security`, "a
  microflow data source moves the rows, not the members").
- **A view entity that adds up everyone's rows** (a total over all customers' invoices) must not be
  readable by a role that may see only its own. Constrain the rule, or read the view inside a microflow
  and return your own object with only that user's numbers.
- **Member access is part of the rule.** When a role may see only some fields (a customer sees a
  product's name and SKU, never its cost), list them: `grant read (Name, Sku) on entity Sales.Product
  to Sales.Customer;`. A `read *` rule also makes attributes added later readable; a member list leaves
  them unreadable (mxcli's `manage-security`, "Members added later").
- **Leave server-set fields out of the write list.** A total, a status or a decision date is set by a
  microflow, which does not need the right; when the role may write it, the browser can too. A
  `write (...)` list drops what it does not name, so keep in it the associations a picker or a "new"
  button sets, or those turn read-only.
- **Grant each microflow and page only to the roles that use it.** Mendix hides a button whose
  microflow or page the role may not run or view. That is the shape to keep: a Manager-only action is
  granted to the Manager role and absent for everyone else, and the microflow can still check the
  current user's role as a second line.
- **A microflow that completes a workflow task** (approve, reject) first checks that the person
  clicking is one of the task's targets: retrieve the task's target users over
  `System.WorkflowUserTask_TargetUsers` and refuse when `[%CurrentUser%]` is not among them. Grant the
  flow only to the roles the task targets.
- **The guest role creates and writes no persistent entity.** When visitors who are not signed in
  give input (a contact form, a sign-up), take it in a non-persistent entity and let a microflow check
  and store it. Whatever the guest role can read is public: an XPath limits it to the rows the request
  makes public, never personal data (lint SEC007). Guest access on (SEC004) stays only when the request
  needs visitors who are not signed in; say so in your report.
- **A native app is the one place guest access is required.** Mendix refuses a native navigation
  profile without anonymous users (CE6078), so with a NativePhone profile turn guest access on. The guest
  role still gets nothing beyond signing in: the phone's sign-in page, its non-persistent form and the
  nanoflows behind it (the `native-mobile` skill).

