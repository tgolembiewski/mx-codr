# Modules and folders, in full

The module-structure skill states these rules in short; here they are with their reasons and examples.

## The two questions

Two questions come before any document is created: *is this a new module*, and
*which folder does it go in*. Getting them wrong is cheap today and expensive
later — a module is the unit Mendix secures, versions and (eventually) replaces.

The **mechanics** — `MOVE`, the `folder:` page property, the `folder '...'`
microflow clause — live in mxcli's own
[organize-project](../../../../.ai-context/skills/organize-project/SKILL.md). This
skill is the decision, not the syntax.

## When a new module is justified

A module should work as a standalone, replaceable service. Three triggers, each with the test that settles it:

**1. Business domain / bounded context.** Could this be lifted out and replaced by a
bought system, without the rest of the app noticing anything but a changed
integration? Then it is a module. Invoicing, CRM, Inventory each own their data and
publish what others may use.

**2. Reuse across apps.** Another app or another team would consume it. It becomes
its own module with a deliberate public surface (see *Shared modules* below), not a
folder inside yours.

**3. Integration boundary.** One module per external system — its REST/OData client,
mappings and entities. When the vendor changes, the blast radius is that one module.

### Not reasons to make a module

- *"It is getting big."* Size is a folder problem first. Split when the domain
  splits, not when the document list gets long.
- *"These are all pages."* That is a type, not a boundary.
- *"A different developer wrote it."* Ownership is not a boundary either — two
  people can own two processes in one module.
- *"This entity is only used here."* Then it is already in the right module.

## Folder structure: by process

Mendix documents two options — by process and by entity. **This project uses
process.** Folders name what the business does, and a document sits with the
process it serves:

```
Billing/
├── _Setup/          startup, demo data, configuration, test support (data reset)
│   ├── FNC/
│   └── ENV/
├── Invoicing/       raise and correct an invoice
│   ├── UI/          Invoice_Overview, Invoice_Edit
│   ├── FNC/         ACT_Invoice_Save, SUB_Invoice_Number
│   └── ENV/         ENUM_InvoiceStatus, PaymentTermsDays, JSON_Invoice
├── Chasing/         remind, escalate, write off
├── CustomerAdmin/   maintain customers
└── _Shared/         used by more than one process (UI/, FNC/, ENV/ again)
```

The rules:

- **Every document lives in a folder.** Nothing at module root, enumerations and
  constants included. A module root full of documents is the state a module decays
  into, and it decays quickly. Entities have no folders (the domain model is one canvas).
- **Each process folder holds three kind folders, and only these:** `UI` for pages and
  snippets, `FNC` for microflows and nanoflows, `ENV` for everything else --
  enumerations, constants, Java and JavaScript actions, JSON structures, mappings,
  REST and OData services, workflows, scheduled events. A process with thirty
  documents of every kind in one list is unreadable; three short lists are not.
  Create each document in place with a `folder '...'` clause; one created without it
  is moved in the same script (mxcli's `organize-project` has the full syntax):

  ```sql
  create or modify microflow Invoicing.ACT_Invoice_Send ($Invoice: Invoicing.Invoice)
  folder 'Invoicing/FNC'
  begin
    @caption 'Mark the invoice as sent'
    change $Invoice (IsSent = true) commit;
  end;
  create or modify page Invoicing.Invoice_Overview folder 'Invoicing/UI'
  (Title: 'Invoices', Layout: Atlas_Core.Atlas_Default) {
    -- the page's widgets
  };
  move enumeration Invoicing.ENUM_InvoiceStatus to folder 'Invoicing/ENV';
  ```
- **Process folders are named for the business, never for a document type.**
  `Microflows/`, `Pages/`, `Snippets/`, `Logic/` are banned, and `UI`, `FNC`, `ENV`
  appear only as the last folder: `Invoicing/UI`, never `UI/Invoicing`.
- **`_Setup` and `_Shared` carry an underscore** so the two non-process folders sort
  to the top and read as different in kind.
- **A document used by two processes moves to `_Shared/`** — it is never copied.
  If `_Shared` grows past a handful of documents, that is the signal a process is
  hiding in there unnamed.
- **Sub-folders only when a process genuinely has steps.** `Chasing/Escalation/` is
  fine when escalation is several documents; not when it is one.

Consistency beats cleverness: whichever names you pick, every module in the app uses
the same style.

## Shared modules look different

A module other apps consume carries the Marketplace layout instead of processes:

```
PaymentsConnector/
├── _Docs/     readme snippet, version constant (semantic version)
├── UseMe/     everything a consumer may call — the public surface
└── Private/   internals consumers must not touch
```

`UseMe` is the contract. If something needs to move out of `Private`, that is a
deliberate act, and a version bump.

