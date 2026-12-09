# Starting a new module, and the checklist

The module-structure skill states these in short; here they are in full.

## Starting a new module

1. Name it for the domain, UpperCamelCase, no `Module` suffix: `Invoicing`, not
   `InvoiceModule`.
2. Create the process folders **before** the first document — `_Setup`, `_Shared`,
   and one per process you already know about, each with its `UI`, `FNC` and `ENV`.
3. Create one module role per level of access, and map each to a single user role.
4. Put the entities the module owns in its own domain model; reach into another
   module's entities only through that module's microflows.
5. Write the whole domain model in **one script, before any page or microflow**:
   entities, associations, enumerations, module roles and their access rules. Under
   `mxcli run --watch` a change to any of those restarts the runtime (about 10 s),
   while a page or microflow hot-applies in about 2 s. Schema once, up front;
   screens and logic as often as you like.

## Validation checklist

- [ ] The domain model, roles and access rules went in first, in one script; pages and microflows after
- [ ] `MyFirstModule` is gone, and the administrators open on a page of the app's own module
- [ ] No document is left that nothing uses; its script in `mdlsource/` is gone too
- [ ] Every document in `<process>/UI`, `/FNC` or `/ENV`, none at module root or in a folder named after a document type
- [ ] No two modules use each other (no cycle); `./mxcli lint -p app.mpr` shows no ARCH001 or CONV008 for the module
- [ ] No document in a Marketplace module was added or changed; the app's own documents live in its own
      modules, changed copies in `<Module>Ext` (`marketplace-check.mjs` shows no warning)
- [ ] A Marketplace document changed before the move is back to what the Marketplace shipped
