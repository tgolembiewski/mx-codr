---
name: app-security
description: "A Mendix app people sign in to: security at Production with strict mode from the first script, roles that include Administration.User, a demo user per role, your entity linked to Administration.Account and the role's access rule constrained on that link, row isolation tested from both sides, refusals proven by attempting the action as the wrong role, secrets and addresses in constants. Use before the first role, access rule or demo user, and before any test of who may see or do what."
---

# App security

Which security choices to make in an app people sign in to, and how to prove them. The syntax is in
mxcli's `manage-security`, `xpath-constraints` and `system-module` skills. Each rule below in full, with
its reasons: `reference/roles-and-rules.md` (level, roles, linked data, server rules) and
`reference/secrets-and-proof.md` (secrets, addresses, queries; what the runtime answers a forged call, and
the checklist of tests).

## Security on is the whole login

With security on the runtime serves its own sign-in page: no login page of your own. Set it in the first
script, before the first page or rule:

```sql
mdl 1;
alter app security ( SecurityLevel: production, StrictMode: true, EnableDemoUsers: true );
```

- **Production, not Prototype**: Prototype ignores the XPath on access rules. **Strict mode on** (the one
  exception: an offline profile on Mendix before 11.12.5; say so in your report).
- **Fix every SEC004-SEC008 and SEC010-SEC013 that `./mxcli lint -p App.mpr` reports**: a list empty for
  a role, a data source crossing an association the role may not read, a member the role may not read, a
  level that ignores your rules; guest access and personal data below.
- **Guest access and personal data.** Guest access on (SEC004) stays only when the request itself needs
  visitors who are not signed in (a public sign-up or catalogue): say so in one line per rule in your report.
  The guest role never reads personal data, and never a whole entity: an XPath limits it to the rows the
  request makes public (SEC007). Other roles read personal data only of their own rows (SEC008), unless the
  request says the role sees everyone's (an administrator): one line in your report. Strict mode on (SEC005);
  an entity with personal data has access rules (SEC006).
- Keep a check of it: read `show project security` back, or prove it in the browser.
- Security off only for an app with no users at all (a kiosk, a pure API); say why in your report.

## Roles and demo users

```sql
mdl 1;
create module role Sales.Customer;
create user role Customer ( ModuleRoles: (Sales.Customer, Administration.User, System.User) );
create demo user 'demo_customer' ( Password: 'Customer1234!', Entity: Administration.Account, UserRoles: (Customer) );
```

- **Every user role for people who sign in includes `Administration.User` and `System.User`.**
- **One demo user per role you sign in as**, with a password the policy accepts (12 characters, letters,
  digits, a symbol). Never remove them; switching them off is the person's step before go-live.
- Keep the passwords out of the tests' source (an env file the Playwright config loads).
- The password policy is set in Studio Pro (mxcli cannot): when asked for, say it is the person's step.
- A change to the Administration module goes in an `AdministrationExt` module (skill `module-structure`).

## Your data, linked to the account

When a role may see only its own rows, link your own entity to `Administration.Account` and constrain the
rule on that link.

- **Never grant your own module roles on `Administration.*` or `System.User`**, and **never extend
  `System.User` or `Administration.Account`**: keep business data in your own entity, linked one-to-one.
- **The link crosses modules: `on delete set null`** (a restrict rule stops the runtime at startup).
- **Constrain on the link with full names and `'[%CurrentUser%]'` quoted**; `CurrentUser()` and
  `$currentUser` fail the build (CE0161).

```sql
mdl 1;
create association Sales.Customer_Account from Sales.Customer to Administration.Account type reference on delete set null;
grant read *, write * on entity Sales.Order to Sales.Customer where [Sales.Order_Customer/Sales.Customer/Sales.Customer_Account = '[%CurrentUser%]'];
```

## Rules that hold on the server

What a page shows is not security; the access rule is. Write each rule for what the role may do anywhere.

- **A page that shows only the user's own rows needs the same constraint on the role's access rule**;
  rules add up, so change the open rule rather than adding a constrained one.
- **A data source microflow skips entity access**: constrain its retrieve to the user. A view entity
  that adds up everyone's rows is not readable by a role that sees only its own.
- **Member access is part of the rule**: `grant read (Name, Sku) on entity Sales.Product to Sales.Customer;`.
  Leave server-set fields (a total, a status, a decision date) out of the write list; keep the associations
  a picker or a "new" button sets.
- **Grant each microflow and page only to the roles that use it**; the microflow may also check the role.
- **A microflow that completes a workflow task** first checks the person is one of the task's targets
  (`System.WorkflowUserTask_TargetUsers`), and is granted only to the roles the task targets.
- **The guest role creates and writes no persistent entity** (a non-persistent entity and a microflow
  that checks and stores). A native app needs guest access on (CE6078), and still nothing beyond sign-in.

## Secrets, addresses and queries

- **A secret goes in a constant with an empty default**, set per environment (`alter settings constant`).
- **A REST address comes from a constant**, through the `{1}` URL template (a base URL cannot take one: CE7247).
- **Never build a query by joining text and a variable**: parameters only.
- **Show text a user typed as text, never as HTML.**

```sql
mdl 1;
create constant Sales.ApiBaseUrl ( Type: String, DefaultValue: 'https://api.example.com' );
create microflow Sales.ACT_Rates_Refresh ()
returns String as $Body
begin
  $Body = call rest service get '{1}/rates' with ({1} = @Sales.ApiBaseUrl) returns String;
  return $Body;
end;
```

## Proving it from both sides

Every rule has two sides, and a test proves both (skill `durable-tests`, "Proving a refusal"): the
permitted role succeeds, and the wrong role is refused by the server. Plant something only one user may see
and assert another user of the same role never sees it, on the page and in the data. Never weaken the app so
that a test can see a message. A forged microflow call refused for security answers HTTP 560 with
`failed for security reasons` in the body; 560 alone is any exception. The runtime's answers in full and the
checklist of what deserves such a test: `reference/secrets-and-proof.md`.
