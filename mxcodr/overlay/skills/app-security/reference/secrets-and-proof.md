# Secrets, addresses, queries, and proving it from both sides, in full

The app-security skill states these rules in short; here they are with the runtime's answers to a forged call and the checklist of tests.

## Secrets, addresses and queries

- **A secret goes in a constant with an empty default.** A default value ends up in every build and
  backup. Set the value per environment: locally with `alter settings constant`, on a server at
  deployment.
- **A REST address comes from a constant.** A written-in `http://localhost:8080` calls the wrong place
  on any other port and in every deployment. Put the address in the URL template; a REST client's base
  URL cannot take a constant in mxcli (CE7247); with an inline call, pass it from the microflow. The same holds for the
  app's own published service: its constant's default names the port in the app's run configuration.
- **Never build a query by joining text and a variable.** Whoever controls the variable controls the
  query. Use a database connection query with parameters, or OQL parameters.
- **Show text a user typed as text, never as HTML.** In an HTML widget a typed script runs in other
  users' browsers; use a dynamic text, or clean the value on save (CommunityCommons `XSSanitize`).

```sql
mdl 1;
create constant Sales.ApiKey ( Type: String, DefaultValue: '' );
create constant Sales.ApiBaseUrl ( Type: String, DefaultValue: 'https://api.example.com' );
alter settings constant @Sales.ApiKey value 'local-dev-key' in configuration 'Default';
create microflow Sales.ACT_Rates_Refresh ()
returns String as $Body
begin
  $Body = call rest service get '{1}/rates' with ({1} = @Sales.ApiBaseUrl) returns String;
  return $Body;
end;
```

`get @Sales.ApiBaseUrl + '/rates'` is stored as that literal text; use the `{1}` template.

## Proving it from both sides

Every rule above has two sides, and a test proves both (skill `durable-tests`, "Proving a refusal"): the
permitted role succeeds, and the wrong role is refused by the server. Plant something only one user may
see (an order number, `SECRET-NOTE-42`), assert another user of the same role never sees it, on the page
and in the data, and its owner does. Never weaken the app so that a test can see a message: keep a
button absent for the role and forge its call instead.

**What the runtime answers a forged microflow call** (a `runtimeOperation` POST to `/xas/`, measured on
Mendix 11.12). HTTP 560 alone proves nothing: it is the runtime's answer to any exception.

| The call | Status | Body |
|---|---|---|
| a role without execute rights on the flow | 560 | `"description":"Executing runtime operation failed for security reasons: <operation id>"`; the runtime log warns "does not have the required permissions" |
| an operation id that does not exist | 560 | the same security text |
| a permitted role, the flow refuses (`show message`) | 200 | `"actionResult":{"type":"Boolean","value":false}` and the text under `instructions` |
| a permitted role, `validation feedback` | 200 | the message under `datavalidation[].errorFields` |
| a parameter of the wrong entity (a server exception) | 560 | `{"result":560,"type":"exception"}`, no description; ERROR in the log |

So a refusal test asserts 560 and the security text (`"type":"exception"` matches the crash as well), and
replays the same recorded call as the permitted role to show the operation id is real. A missing object is
no refusal either: the flow gets an empty parameter and answers 200 with its own message.

A checklist of what deserves such a test, when the app has it:

- the security level and strict mode, read back from the model;
- each row-scoped entity: own rows visible, another user's absent, for every role scoped on it;
- each field a role may not read: absent from the page and from a forged request;
- each action limited to a role (approve and reject, status changes, jobs run on demand, generating a
  document, editing a locked record, admin actions): absent for the others, one forged call refused, the
  same call by the permitted role succeeding. A hidden button alone does not count as tested;
- each published REST or OData service: refused without sign-in, filtered per role, no hidden fields;
- each workflow task: completed by a target user, refused for anyone else.

mxcli's `test-app` has the Playwright vocabulary; sign out at the end of every test.
