---
name: module-structure
description: "Whether new functionality belongs in an existing module or a new one, and the folder structure a module starts with — processes, not document types. Nothing is added to or changed in a Marketplace module: the app's documents go in its own module, changes to a Marketplace document in a <Module>Ext copy. Use before creating a module, before adding the first documents to one, before adding to or changing a Marketplace module, and when deciding where a new page or microflow goes."
---

# Module structure

Two questions come before any document is created: *is this a new module*, and *which folder does it go
in*. The mechanics (`MOVE`, the `folder` clause) are in mxcli's `organize-project`. Each rule below in full,
with its reasons: `reference/modules-and-folders.md` (modules, folders, shared modules) and
`reference/boundaries-and-cleanup.md` (Marketplace modules, which module may use which, unused documents, checks).

## When a new module is justified

Only for (1) a business domain that could be lifted out and replaced by a bought system, (2) something
another app or team will consume, with a deliberate public surface, or (3) one external system (its REST or
OData client, mappings, entities). Size, a document type or a different author is no reason: a folder is.
Name it for the domain, UpperCamelCase, no `Module` suffix: `Invoicing`, not `InvoiceModule`.

## Folder structure: by process

```
Billing/
├── _Setup/          startup, demo data, configuration, test support (data reset)
│   ├── FNC/
│   └── ENV/
├── Invoicing/       raise and correct an invoice
│   ├── UI/          Invoice_Overview, Invoice_Edit
│   ├── FNC/         ACT_Invoice_Save, SUB_Invoice_Number
│   └── ENV/         ENUM_InvoiceStatus, PaymentTermsDays, JSON_Invoice
└── _Shared/         used by more than one process (UI/, FNC/, ENV/ again)
```

- **Every document lives in a folder**, enumerations and constants too; nothing at module root. Entities
  have no folders.
- **Each process folder holds three kind folders, and only these**: `UI` (pages, snippets), `FNC`
  (microflows, nanoflows), `ENV` (everything else). Create each document in place with a `folder '...'`
  clause, or move it in the same script:

  ```sql
  create or modify microflow Invoicing.ACT_Invoice_Send ($Invoice: Invoicing.Invoice)
  folder 'Invoicing/FNC'
  begin
    @caption 'Mark the invoice as sent'
    change $Invoice (IsSent = true) commit;
  end;
  move enumeration Invoicing.ENUM_InvoiceStatus to folder 'Invoicing/ENV';
  ```
- **Process folders are named for the business**: never `Microflows/`, `Pages/`, `Snippets/`, `Logic/`;
  `UI`, `FNC`, `ENV` only as the last folder (`Invoicing/UI`).
- `_Setup` and `_Shared` carry an underscore. A document used by two processes moves to `_Shared/`, never
  copied. Sub-folders only when a process has real steps.
- A module other apps consume uses the Marketplace layout instead: `_Docs/`, `UseMe/` (its public
  surface), `Private/`.

## Marketplace modules: never add to them, never edit them

A Marketplace module is one whose `Source` in `./mxcli -p app.mpr -c "list modules"` reads
`Marketplace v4.3.2`. Its next update deletes a document you added to it and undoes a change you made.

- **Never create a document in one.** The app's documents go in its own module, even when they only work
  with that module's data.
- **Use what the module offers for this**: its constants, its snippets on your pages, its microflows called
  from yours, its `UseMe`/`USE_ME` folder.
- **A Marketplace document truly has to change:** copy it into a module of your own named `<Module>Ext`,
  change the copy, point the callers at it, and leave the original as shipped. Read
  [reference/marketplace-ext.md](reference/marketplace-ext.md) before you touch anything in a Marketplace module.

## Which module may use which

Modules use each other's documents freely; nothing is declared. Keep the direction: **no cycles**; feature
modules use the domain, never the other way round. Each user role maps to exactly
**one** module role per module (lint rule CONV008). Reach into another module's entities only through its
microflows.

## Schema first

Write the whole domain model in **one script, before any page or microflow**: entities, associations,
enumerations, module roles and their access rules. Under `mxcli run --watch` a change to any of those
restarts the runtime (about 10 s), while a page or microflow hot-applies in about 2 s. Starting a new
module step by step, and the checklist for work in a module: `reference/starting-and-checklist.md`.

## MyFirstModule goes once the app has its own module

A new Mendix app starts with `MyFirstModule`, which is scaffolding: remove it as soon as the app has a
module of its own with pages, in the order `reference/my-first-module.md` gives (home pages and menu
first, then its module role out of every user role, then the drop).

## Nothing left behind

When a data source flow, a probe or a page gives way to another, drop the old one in the same script, and
its `create` in `mdlsource/` too. Before you call the work finished, drop the documents of the app's own
modules that nothing uses: no reference (`list references to`), its name in no Java, JavaScript, theme or
test file, and a copy of the app still passing `./mxcli docker check` without it. One kept on purpose says
why in its documentation comment.

## Check it

`./mxcli lint -p app.mpr` shows no ARCH001 or CONV008, and no document of the app's modules sits at module
root or in a folder named after a document type. Before you call work in a module finished, and after any
script that touched a Marketplace module:

```bash
node <this skill's folder>/marketplace-check.mjs -p app.mpr     # --module WorkflowCommons for one
```

`warning ... added`: move the document into your own module. `warning ... changed`: make the change in
`<Module>Ext` and restore the original. `note ... differs` needs nothing. `not checked` is not clean: say
which modules and why in your report. What each line means in full: `reference/boundaries-and-cleanup.md`.

