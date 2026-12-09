---
name: reuse-and-snippets
description: "When to reuse a microflow, when to share a page, and when to extract a snippet instead of copying widgets. Use when creating or changing a page, snippet or microflow, and whenever the same widget block or business step is about to appear in a second place."
---

# Reuse and snippets

Each rule below in full, with its reasons and examples: `reference/microflows-and-pages.md` (the decision,
microflows, pages) and `reference/snippets-and-checks.md` (snippets, fragments, the circular case, the
catalog queries that count who uses what).

## The test that decides it

**Reuse when the two copies are the same *business* thing, not when they merely look alike.**

Ask: *when this changes, must the other one change too?*

- **Yes** — extract. One definition, used twice.
- **No** — leave the duplication. It is two things that happen to look alike.
- **Do not know yet** — leave it. Extract on the second real change, not on the
  first resemblance.

## Microflows

Once a second flow needs the same business step, extract it into a `SUB_` microflow and call it from both
(the prefixes and shapes are mxcli's `patterns-crud`). First find who already does it:

```bash
./mxcli -p project.mpr -c "search 'discount'"
./mxcli -p project.mpr -c "show callers of Sales.SUB_Order_ApplyDiscount"
```

A `SUB_` with one call site and no second in sight is an extra hop, not reuse: count call sites, not
calling flows.

## Pages

A page that is 80% the same but needs a different title, a different button or a hidden field is **two
pages**, not one shared page with conditions on it. What is usually shareable is a region of it: a snippet.

## Snippets

**When a block of widgets appears on more than one screen, extract a snippet and
include it with `snippetcall`.**
Name it with the `SNIPPET_` prefix (lint CONV005), give it a parameter so it shows each screen's data, and
call it:

```mdl
snippetcall OrderDetail_OrderHeaderSnippet (snippet: Sales.SNIPPET_OrderHeader, params: (Order = $Order))
```

One trap, measured on 11.13.0: inside a snippet's `params`, a **quoted** entity
name fails to resolve — `params: { $Invoice: RT."Invoice" }` exits with
`entity not found: RT."Invoice"` even though the entity exists. Write the entity
unquoted there (`RT.Invoice`), whatever the general quoting advice says.

A snippet used by two processes belongs in the module's `_Shared/` folder — see
[module-structure](../module-structure/SKILL.md). Never in a Marketplace module, even when it shows
that module's data: the module's next update deletes it.

**Never share a view with a `define fragment`**: a fragment is expanded into copies when the script runs and
never exists in the app, so a later change does not reach the pages. If the screens must stay in step, it is
a snippet.

**A navigation snippet that opens pages which call it**: a placeholder snippet first, then the pages, then
fill the snippet in with `create or modify snippet`, never `create or replace` (a new UUID breaks every page
already pointing at it; the pattern is in mxcli's `overview-pages`).

## Check it

`./mxcli check script.mdl -p project.mpr --references` passes, and a repeated widget block is a snippet, not a
copy and not a fragment. Who uses each snippet and `SUB_`: the catalog queries in
`reference/snippets-and-checks.md`.
