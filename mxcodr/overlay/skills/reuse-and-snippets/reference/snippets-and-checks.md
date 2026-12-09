# Snippets, fragments, the circular case and the checks, in full

The reuse-and-snippets skill states these rules in short; here they are with their reasons. Links are written
from the skill's own folder (one level up from this file).

## Snippets

**When a block of widgets appears on more than one screen, extract a snippet and
include it with `snippetcall`.**

Name it with the `SNIPPET_` prefix. This project's linter enforces that in
[`conv005_snippet_prefix.star`](../../../.claude/lint-rules/conv005_snippet_prefix.star),
so a snippet named `Order_Header` is reported even though some bundled examples
use the shorter form.

```mdl
create snippet Sales.SNIPPET_OrderHeader
(
  params: ( $Order: Sales.Order )
)
{
  layoutgrid OrderHeaderSnippet_HeaderLayout {
    row {
      column (desktopwidth: 12) {
        dynamictext OrderHeaderSnippet_HeadingText (content: 'Order', rendermode: H3)
      }
    }
  }
}
```

Used from every page that needs it:

```mdl
snippetcall OrderDetail_OrderHeaderSnippet (snippet: Sales.SNIPPET_OrderHeader, params: (Order = $Order))
```

A snippet with a parameter is what lets the same block render different data on
each screen, which is what keeps you from needing a second near-identical snippet.
The full page-side syntax is in [overview-pages](../../../.ai-context/skills/overview-pages/SKILL.md).

One trap, measured on 11.13.0: inside a snippet's `params`, a **quoted** entity
name fails to resolve — `params: { $Invoice: RT."Invoice" }` exits with
`entity not found: RT."Invoice"` even though the entity exists. Write the entity
unquoted there (`RT.Invoice`), whatever the general quoting advice says.

A snippet used by two processes belongs in the module's `_Shared/` folder — see
[module-structure](../module-structure/SKILL.md). Never in a Marketplace module, even when it shows
that module's data: the module's next update deletes it.

## Snippets, not fragments

A `define fragment` is **not** a way to share a view. Fragments are script-scoped
and transient: they are expanded into deep-cloned copies at execution time and
never exist in the app, so a later change to the fragment does not reach the pages
that used it. See [fragments](../../../.ai-context/skills/fragments/SKILL.md).

- **Snippet** — a real document in the model, edited once, live on every page that
  calls it. This is what "views should use snippets" means.
- **Fragment** — a scripting convenience for writing repetitive MDL in one file.

If the requirement is that the screens stay in step, it must be a snippet.

## The circular case

When a navigation snippet references pages (`show page`) and those pages reference
the snippet (`snippetcall`), neither can be created first. The placeholder pattern
in [overview-pages](../../../.ai-context/skills/overview-pages/SKILL.md) solves it: create a placeholder
snippet, create the pages, then fill the snippet in with
`create or modify snippet`.

Use `create or modify`, never `create or replace`, for that fill-in step —
`replace` mints a new UUID and silently breaks every page already pointing at the
old one. That warning is spelled out in `overview-pages`; read it there before
attempting the pattern.

## Check it

The reuse rule has no lint code; count users from the catalog (after `refresh catalog full`):

```bash
./mxcli -p app.mpr -c "refresh catalog full; select TargetName, count(distinct SourceName) as users from catalog.refs where TargetName in (select QualifiedName from catalog.snippets) group by TargetName"
./mxcli -p app.mpr -c "select TargetName, count(*) as refs, count(distinct SourceName) as flows from catalog.refs where RefKind = 'call' and TargetName like '%SUB_%' group by TargetName"
./mxcli lint -p app.mpr | grep CONV005
```

A snippet with `users` below 2, or a `SUB_` with one ref and no second caller in sight, is a
candidate to inline. A snippet listed in neither result is unused. `CONV005` — a snippet not
named `SNIPPET_…`.

## Validation checklist

- [ ] The extracted thing answers "yes" to *when this changes, must the other change too?*
- [ ] A new `SUB_` has, or will genuinely have, more than one call site
- [ ] `show callers of` was consulted before duplicating an existing microflow
- [ ] A repeated widget block is a snippet, not a copied block and not a fragment
- [ ] Every snippet is named `SNIPPET_…`
- [ ] Near-identical pages were kept separate rather than merged behind conditions
- [ ] `./mxcli check script.mdl -p project.mpr --references` passes
