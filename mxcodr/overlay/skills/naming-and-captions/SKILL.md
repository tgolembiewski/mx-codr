---
name: naming-and-captions
description: "Business-readable names and captions: a variable says what it holds, never its type; every activity and decision carries a caption in business words, a decision's as the question its expression answers (true = yes); a loop's text in its annotation; every widget named `<Page>_<What><Type>`, unique in the app. Use when writing or changing any microflow, nanoflow, rule or page."
---

# Naming and captions

A microflow is read in Studio Pro as a diagram, by people who did not write it: they see the variable names and
the captions on the boxes. Each rule below in full, with its reasons and more examples:
`reference/captions-and-names.md` (activities, variables, widgets, quotes) and `reference/decisions-and-flows.md`
(decisions, loops, error handlers, event handlers, letting the database do the work, positions).

## Caption every activity as you write it

**Every statement gets an `@caption` on the line directly above it**, typed together with the statement:
retrieve, create, change, commit, delete, rollback, call, show page, close page, show message, log, list
operation, validation feedback, `declare`, `set`. Not `return`, `raise error`, the structure (`begin`,
`end ...`, `else`, `when`) or loops (they take an `@annotation`). The caption is a short verb phrase saying
what the step does for the business: `'Record the approval'`, never Mendix's default (`'Change Order'`,
`'Call microflow SUB_User_DisplayName'`) or a restatement of the line.

```mdl
  @caption 'Approval already decided?'
  if $Order/ApprovalStatus != Sales.ApprovalStatus.Pending then
    return false;
  end if;
  @caption 'Find who is deciding'
  $DeciderName = call microflow Sales.SUB_User_DisplayName();
  @caption 'Record the approval'
  change $Order (ApprovalStatus = Sales.ApprovalStatus.Approved, DecisionBy = $DeciderName) commit;
```

No lint rule sees activity captions: read the flow back (`describe microflow`) and check every statement.

`check` passes and the build fails (CE0117) on a `{1}` in `show message`, `log` or `validation feedback`
that is not a String: `with ({1} = toString($LineCount))`. Also write `count` in its own step, an `if`
operand in parentheses, and no OQL in an expression (`startsWith`/`contains` for `like`, `$S = empty` for `is null`).

## Decision captions

**Every decision's caption is the question it answers, and true means "yes" to it.** Without one Mendix
shows the expression itself. The `@caption` goes directly above the `if` (after any `@position`); an
`@annotation` after the caption, never before it.

| Expression | Caption |
|---|---|
| `$Customer = empty` | `'No customer?'` -- never `'Customer exists?'` |
| `$Customer != empty` | `'Customer found?'` -- never `'Customer missing?'` |
| `$Invoice/IsPaid = false` | `'Invoice still unpaid?'` -- never `'Invoice paid?'` |
| `$Order/Total > 1000 and $Order/IsRush` | the whole condition: `'Large rush order?'` |

Never the expression (`'TotalAmount > 1000'`) or what happens next (`'Go to escalation'`). Flip an
expression and reword its caption in the same edit. Lint **MXC001** warns when a comparison with `empty`
and its caption disagree: change only the caption.

**A `loop` or `while` takes an `@annotation`, never `@caption`** (dropped; `mxcli check` warns):

```mdl
@annotation 'Fill the chart one month at a time, oldest first'
while $MonthBack >= 0
begin
  set $MonthBack = $MonthBack - 1;
end while;
```

## Variable names

**Name what the value means to the business**, short and unabbreviated: `$OverdueInvoices`, not `$List1`,
`$tmp` or `$Invoice_List`; `$UnpaidCount`, not `$Int1`; `$IsAboveApprovalLimit`, not `$Bool2`. Never restate
the type (`$Order_Obj`); with two of a kind, `$OriginalOrder` and `$ReplacementOrder`. Boolean attributes
start with `Is`, `Has`, `Can`, `Should`, `Was` or `Will` (lint CONV001). When two members take the same new
value, compute it once into a named variable.

## Widget names

**Name every widget `<Page>_<What><Type>`**, unique in the app: the page's name without module and
underscore (`Order_Detail` is `OrderDetail`; a snippet: its name without `SNIPPET_`, plus `Snippet`), what it
holds in whole business words, and one type word:

| Widget | Type word | Widget | Type word |
|---|---|---|---|
| actionbutton | `Button` | datagrid | `Grid` |
| linkbutton | `Link` | listview, gallery | `List` |
| textbox, textarea | `Input` | dataview | `Form` |
| combobox | `Picker` | container, groupbox | `Box` |
| datepicker | `Date` | layoutgrid | `Layout` |
| checkbox, radiobuttons | `Choice` | snippetcall | `Snippet` |
| dynamictext, text | `Text` | grid filter | `Filter` |
| image | `Image` | tabcontainer / tab page | `Tabs` / `Tab` |

`OrderDetail_GenerateInvoiceButton`, `Dashboard_OverdueValueText`; never `textBox1`, `ctKpi3` or a number at
the end. Renaming a widget breaks a test that finds `.mx-name-<old>`: rename both.

## Quotes in texts

Double a single quote: `@caption 'Load the customer''s invoices'`. A backslash is no escape: `'a\nb'` shows
as four characters.

## Flows that are safe to read

- **An `on error` handler is noticed**: it logs (with `$latestError/Message`), shows a message, `raise error;`
  or returns; never `on error continue` with nothing else.
- **An after-commit handler commits its own object `without events`**; a before-commit handler that can
  return false is registered with `raise error`; better, validate in the `ACT_` microflow behind Save.
- **A text never set is `empty`, not `''`.** `default ''` on a String attribute is no default: a new
  object's attribute starts empty (null) and `$Obj/Attr = ''` is false. Compare with `empty`, or give a non-empty default.
- **Let the database do it**: a total or count from an OQL view, the subset in the retrieve's XPath, the
  newest row by one sorted retrieve (`first`), no retrieve inside a loop; a list that only retrieves rows
  takes a `database` data source.
- **Leave `@position` out**: mxcli lays the flow out; a statement with `@position` is never moved.

The validation checklist for these rules: the end of `reference/decisions-and-flows.md`.
