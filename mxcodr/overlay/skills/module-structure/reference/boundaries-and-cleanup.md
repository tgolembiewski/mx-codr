# Marketplace modules, which module may use which, and clean-up, in full

The module-structure skill states these rules in short; here they are with their reasons.

## Marketplace modules: never add to them, never edit them

A Marketplace module is one whose `Source` in `./mxcli -p app.mpr -c "list modules"` reads
`Marketplace v4.3.2` (Administration, Atlas_Core, DataWidgets, WorkflowCommons, ...). Updating it from
the Marketplace replaces the whole module: **a document you added to it is deleted, and a document you
changed in it goes back**, without a warning (an app lost the documents it had added to
WorkflowCommons, and its edits of snippets there, that way).

- **Never create a document in one.** An app microflow, page, snippet, entity or enumeration goes in the
  app's own module, even when it only works with that module's data (a page over
  `Administration.Account` is `Shop.Account_Overview`; a workflow's task page is created in the module
  that owns the workflow, not in WorkflowCommons).
- **Use what the module offers for this**, all set from your side: its constants (set per configuration
  with `alter settings constant`), its snippets placed on your own pages, its microflows called from your
  after-startup microflow or your buttons, the documents in its `UseMe`/`USE_ME` folder.
- **A Marketplace document truly has to change:** copy it into a module of your own named `<Module>Ext`,
  change the copy, point the callers at it, and leave the original as shipped. How, step by step:
  [marketplace-ext.md](marketplace-ext.md) -- read it before you touch anything in a
  Marketplace module.

## Which module may use which

A module uses another's documents by referring to them; nothing is declared. **No cycles.**
If A uses B and B uses A, you have one module wearing two names, or a third module waiting
to be extracted (the one exception: a solution module and its adaptable counterpart).

Point the references at the more stable side: features use the domain, never
the other way round.

Find the violations with `./mxcli graph-report -p app.mpr` (cycles, cross-module coupling) and
`./mxcli lint -p app.mpr` (ARCH001: a page reading another module's entities).

Security follows the same boundary: each user role maps to exactly **one** module
role per module (lint rule CONV008), so a module's roles describe that module's
access and nothing else.

## Nothing left behind

A document nothing uses still costs: a reader takes it for live code, and a re-run of an old
script edits it instead of the one the app uses. When a data source flow gives way to a
`database` source, a probe has answered, or a page was replaced, drop the old one in the
same script, and its `create` in `mdlsource/` too:

```sql
drop microflow Shop.DS_Customers;
drop enumeration Shop.ENUM_OldStatus;
```

**Nothing left that nothing uses.** Before you call the work finished, look for microflows,
nanoflows, pages, snippets, enumerations and Java actions of the app's own modules that nothing
uses, and drop them. A document is unused only when three things agree: no reference in the model
(`list references to`, which covers calls, pages, navigation, settings, scheduled events and
published services), its name in no Java, JavaScript, theme or test file, and a copy of the app
still passing `./mxcli docker check` without it. A document kept on purpose (an API for later, a
page opened only by its URL) stays; say why in its documentation comment, and capture it in the project brain
(`./mxcli brain capture`, never promoted by you) if it is a decision.

## Check it

`./mxcli lint -p app.mpr` shows no ARCH001 or CONV008 (a module role mapped to more than one user role), and
no page, snippet, microflow or nanoflow of the app's modules sits at module root or in a folder named after a
document type (`select QualifiedName, Folder from catalog.pages where Folder = '' or Folder in
('Pages','Microflows','Nanoflows','Snippets','Entities')`, the same for the other catalogs).

Before you call work in a module finished, and after any script that touched a Marketplace module:

```bash
node <this skill's folder>/marketplace-check.mjs -p app.mpr     # --module WorkflowCommons for one
```

It compares every Marketplace module with the package version the app records (`mxcli marketplace diff`;
needs `./mxcli auth login`, about 5 s a module, longer the first time). `warning ... added` is a
document the next update deletes: `move microflow Administration.ACT_X to folder 'Admin/FNC' in Shop;`
(the same for pages, snippets, nanoflows, enumerations), then fix what pointed at it. `warning ... changed`
is an edit the update undoes: make it in `<Module>Ext` and restore the original. A `note ... differs`
needs nothing from you: the app has no baseline, and Mendix's own app template ships some Marketplace
documents changed. `not checked` is not clean: say which modules and why in your report.
