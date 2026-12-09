# Decision captions, safe flows and the database, in full

The naming-and-captions skill states these rules in short; here they are with their reasons and examples.

## Decision captions

**Every decision's caption is the question it answers**, so both outgoing branches read as its answer.
An `if` with no `@caption` does not come out blank: Mendix fills the caption with the expression itself
(`'$Invoice/IsPaid = false'`), which tells a reader nothing. The decision's `@caption` goes on the line
directly above the `if`, after any `@position`; an `@annotation` goes after the caption, never before it
(before, mxcli turns it into a free note attached to nothing).

```mdl
@caption 'Invoice still unpaid?'
if $Invoice/IsPaid = false then
  set $UnpaidCount = $UnpaidCount + 1;
end if;
```

- Say what is decided, ending with `?`: `'Order over approval limit?'`
- Not a restatement of the expression: `'TotalAmount > 1000'`
- Not what happens next: `'Go to escalation'` — that is the branch, not the question

mxcli lints an empty caption, and a caption that is a compound or long condition, as **CONV012**; `check`
notes such an `if` with no `@caption` (info). A short single test (`$A > 0`) left as its own caption is
reported by neither, so a silent lint does not prove it: every `if` you wrote has a caption.

### The caption asks what the expression tests

**A decision's caption asks exactly the question its expression answers, so true means "yes" to the
caption.** The true branch is the one a reader follows for "yes"; a caption with the opposite polarity
sends them down the wrong branch.

| Expression | Caption |
|---|---|
| `$Customer = empty`, `not($Customer != empty)` | `'No customer?'`, `'Customer missing?'` -- never `'Customer exists?'` |
| `$Customer != empty`, `not($Customer = empty)` | `'Customer found?'`, `'Has a customer?'` -- never `'Customer missing?'` |
| `$Invoice/IsPaid = false`, `not($Invoice/IsPaid)` | `'Invoice still unpaid?'` -- never `'Invoice paid?'` |
| `$Order/Total > 1000 and $Order/IsRush` | the whole condition: `'Large rush order?'` |

When you flip an expression (`=` to `!=`, add or drop a `not`), reword its caption in the same edit,
and the other way round; changing one without the other inverts what the canvas says.

mx-codr installs the lint rule **MXC001** (`.claude/lint-rules/mxcodr_decision_caption_polarity.star`):
it warns when a comparison with `empty` and its caption disagree, e.g. `'Role Guest exists?'` over
`$UserRole_Guest = empty`. Fix it by changing only the caption (`'No role Guest?'`); swap the expression
and the branches only when the person asks, and never in a flow someone drew in Studio Pro.

### The exception: `loop` and `while`

A Mendix loop has no caption property, so `@caption` on a `loop` or `while` is dropped (`mxcli check` warns)
-- but a loop takes an `@annotation`, a note as if drawn in Studio Pro:

```mdl
@annotation 'Fill the chart one month at a time, oldest first'
while $MonthBack >= 0
begin
  set $MonthBack = $MonthBack - 1;
end while;
```

An annotation is drawn at the **loop's own `@position`**, not beside it, so at the default position it
can land across the branch labels of a split inside the loop. Move the loop's position if that happens;
leave the rest of the generated layout alone.

## Flows that are safe to read

Where the flow does something the canvas does not say:

- **An error handler is noticed.** When you add an `on error` handler, have it log, show a
  message, `raise error;` or return, and let its log name the error itself
  (`$latestError/Message`, or `$latestHttpResponse` after a REST call), not only that
  something failed. `on error continue` with nothing else hides the failure (lint CONV014).
- **An after-commit handler commits its own object `without events`**; with events it
  starts itself again, without end. A before-commit handler only changes attributes.
- **A before-commit handler that can return false is registered with `raise error`**,
  or the save is skipped and the user gets no message. Better still, put the check in
  the `ACT_` microflow behind the Save button with `validation feedback`, and keep the
  handler as the last guard: a plain Save button over such an entity shows only "An
  error has occurred".
- **`without events` on an entity whose handler sets or checks something** skips that
  work silently. Set those values in the flow, or keep the events; inside the entity's
  own handler `without events` is right.
- **A text never set is `empty`, not `''`.** `default ''` on a String attribute is no default: a new
  object's attribute starts empty (null) and `$Obj/Attr = ''` is false. Compare with `empty`, or give a non-empty default.

```mdl
@caption 'Store the order'
commit $Order
  on error begin
    @caption 'Record why the order was not stored'
    log error 'Saving order {1} failed: {2}' with ({1} = $Order/Number, {2} = $latestError/Message);
    raise error;
  end error;
```

## Let the database do it

A loop over database rows reads well and runs slowly. When the flow only needs a total, a count, the
newest row or a subset, ask the database for exactly that:

- Totals and counts over many rows: an OQL view entity (mxcli's `write-oql-queries`)
  computes them in one query; `count()` or `sum()` after a full retrieve is no faster.
- No retrieve, Java action or data-reading sub-microflow per row inside a loop: one
  retrieve before the loop, over the association, or an OQL view.
- A subset: put the condition in the retrieve's XPath, not in an `if` after it.
- The largest or smallest: one sorted retrieve of the first row, not a loop that keeps
  the highest value.
- An index for each search the app makes, `=` columns first; drop an index no search
  uses (it only slows saving), unless Java, OQL or an outside client filters on it.
- A grid, list view or gallery whose data source flow only retrieves rows takes a
  `database` data source instead (`'[%CurrentObject%]'` for the enclosing object), so
  the database pages, sorts and filters; drop the old flow in the same script.
- A grid over a view entity shows the view's own columns: compute a value in the view's
  OQL, not in a column expression through an association, which fails at runtime
  (`Operator * not supported in expression *(, 100)`).

```mdl
@caption 'Find the latest reminder for the invoice'
retrieve $LatestReminder from Chasing.Reminder
  where [Chasing.Reminder_Invoice = $Invoice]
  sort by Chasing.Reminder.SentOn desc
  first;
```

## Where the activities go

**Nowhere you have to decide.** Leave `@position` out and mxcli lays the flow out
(mendixlabs/mxcli#1154). A statement that carries `@position` is **never moved**, so a few
hand-placed statements in an automatic flow overlap boxes and lines. Place everything or
nothing; prefer nothing.

## Validation checklist

- [ ] No variable named `$Int1`, `$tmp`, or only its own type (`$Invoice_List`); no loop does what one retrieve could
- [ ] Every widget named `<Page>_<What><Type>` (`OrderDetail_GenerateInvoiceButton`)
- [ ] Every `if` caption is a question — not the expression Mendix fills in by default
- [ ] Every `if` caption asks what its expression tests (true = yes); `./mxcli lint` shows no MXC001
- [ ] Every activity (every statement but `return`, `raise error`, structure and loops) has a business-operation `@caption` — none read as Retrieve/Change/Commit/Call/Show page + type
- [ ] Loops labelled with `@annotation`, never `@caption`
- [ ] `./mxcli check script.mdl` warns about no dropped loop caption
