# Activity captions, variable and widget names, in full

The naming-and-captions skill states these rules in short; here they are with their reasons and examples.

## Why

A microflow is read in Studio Pro as a diagram, by people who did not write it: they see the variable names and
the captions on the boxes. This skill makes the flow, and the page, readable from the canvas without opening a shape.

## Caption every activity as you write it

**Every retrieve, create, change, commit, delete, rollback, call, show page, close page, show message,
log, list operation, validation feedback, `declare` and `set` gets an `@caption` on the line above it, typed
together with the statement**: a short verb phrase saying what the step does for the business (`Record the
approval`), never Mendix's default (`Change Order`, *"Call microflow SUB_User_DisplayName"*). A call that
stores its result and a create (`$Line = create ...`) count too. Every decision's `@caption` is the question
it answers (`Approval already decided?`, below). Activities are the ones that get forgotten:

- `'Load the current board'` not `'Retrieve Game'`; `'Open the decoding board'` not `'Show page Game_Board'`
- `'Score the seated line'` not `'Call microflow SUB_Game_Score'`; `'Mark hidden peg 1 as taken'` not `'Change variable'`

Nor a caption that only restates its line (*"Save the ticket"* over `commit $Ticket`, *"Work out the
value"* over a `set`) or a placeholder: say why the step runs (*"Record who closed the ticket"*). If the
honest caption equals the default, find the business operation.

```mdl
  @caption 'Approval already decided?'
  if $Order/ApprovalStatus != Sales.ApprovalStatus.Pending then
    return false;
  end if;
  @caption 'Find who is deciding'
  $DeciderName = call microflow Sales.SUB_User_DisplayName();
  @caption 'Load the order''s lines'
  retrieve $OrderLines from Sales.OrderLine where Sales.OrderLine_Order = $Order;
  @caption 'Record the approval'
  change $Order (ApprovalStatus = Sales.ApprovalStatus.Approved, DecisionBy = $DeciderName) commit;
  @caption 'Open the approved order'
  show page Sales.Order_Details (Order = $Order);
```

## Before you finish a flow

No lint rule sees activity captions (CONV012 is decisions only). Read the flow back (`./mxcli -p app.mpr -c
"describe microflow Module.Flow"`) and check, line by line: **every statement has an `@caption` line
directly above it** -- except `return`, `raise error`, the structure (`begin`, `end ...`, `else`, `when`)
and loops, which take an `@annotation`. One statement without, or with a caption that is the default
(`Commit $Line`), and the flow is not done: add the caption and read it again.

One more thing `./mxcli check` passes and the build fails with CE0117: a `{1}` in `show message`, `log` or `validation feedback` that is not a String (`with ({1} = toString($LineCount))`, not `$LineCount`).
`check` refuses the other CE0117 causes, so write them right first: `count` in its own step (`$LineCount = count $Lines;`), an `if` operand in parentheses (`'Total: ' + (if $Paid then 'paid' else 'open')`), and no OQL in an expression: `startsWith`/`endsWith`/`contains` for `like`, `$N >= 1 and $N <= 5` for `between`, `$N = 1 or $N = 2` for `in (...)`, `$S = empty` for `is null`.

## Variable names

**Name what the value means to the business, in as few words as stay clear.**

Good names are short, unabbreviated, and would make sense to whoever asked for the feature:

- `$OverdueInvoices`, not `$List1`, `$tmp`, `$x`
- `$UnpaidCount`, not `$Int1`
- `$IsAboveApprovalLimit`, not `$Bool2`

Boolean *attributes* follow the same idea with a fixed prefix — `Is`, `Has`, `Can`, `Should`, `Was`, `Will` — and lint rule **CONV001** enforces it.

### Do not restate the type in the name

The type is already on the variable: `$Invoice_List`, `$Order_Object` or `$Order_Obj` spends the one
label you get on what the model already shows. Name what distinguishes *this* list from any other list of
the same type:

- `$Invoice_List` → `$OverdueInvoices`
- `$Customer_List` → `$CustomersWithoutEmail`
- `$OrderList2` → `$OrdersAwaitingApproval`

`$Order` is fine when there is one order in the flow; with two, `$OriginalOrder` and `$ReplacementOrder`
beat `$Order` and `$Order2`.

When two members take the same new value (`Quantity` and `NetValue` from one change), compute it once into a named
variable and use the variable in both: repeated arithmetic in one change has read a stale value (`8,250.00` for `6,900.00`).

## Widget names

Mendix keeps a widget name unique on its page only, so `heading`, `btnBack` and `ctPageTop`
end up on every page, and `k1Value` says nothing. A test's `.mx-name-...`, a failure and a log
line then point at a dozen places. **Name every widget `<Page>_<What><Type>`:**

- **Page**: the page's name without module and underscore -- `Order_Detail` is `OrderDetail`.
  In a snippet: its name without `SNIPPET_`, plus `Snippet` -- `CurrentUserSnippet`.
  The page part makes the name unique in the app.
- **What**: whole business words -- the attribute, the action, what it shows.
- **Type**: one word at the end.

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

```sql
create page Shop.Order_Detail (Title: 'Order', Layout: Atlas_Core.Atlas_Default, Params: ( $Order: Shop.Order )) {
  layoutgrid OrderDetail_PageLayout {
    row { column (DesktopWidth: 12) {
      dataview OrderDetail_OrderForm (DataSource: $Order) {
        dynamictext OrderDetail_TitleText (Content: 'Order {1}', ContentParams: ({1} = Number), RenderMode: H2)
        combobox OrderDetail_PriorityPicker (Label: 'Priority', Attribute: Priority)
        actionbutton OrderDetail_GenerateInvoiceButton (Caption: 'Generate invoice', Action: close page)
      }
    } }
  }
};
```

A tile, a value or a section heading is named after what it shows: `Dashboard_OverdueKpiBox`,
`Dashboard_OverdueValueText` -- never `ctKpi3`, `k3Value`, a number at the end or Studio Pro's
`textBox1`. Name them as you write the page: a name repeated on a second page, or one off the
pattern, is a rename later, and renaming a widget breaks a test that finds `.mx-name-<old>`:
rename both.

## Quotes and line breaks in captions and texts

Escape a single quote by doubling it: `@caption 'Load the customer''s invoices'`. A backslash is no
escape in an MDL string: `'a\nb'` is four characters, so a text built with `\n` or `\t` shows them as
they are. Build multi-line text (a generated document) in the Java action that makes it.
