# Grids, lists, charts, button icons and Back, in full

The spacing-and-layout skill states these rules in short; here they are with their reasons and examples.

## Grids

- **A grid filters itself.** When a grid is filtered, use its own filter widgets (`textfilter`,
  `numberfilter`, `datefilter`, `dropdownfilter`), never text boxes and checkboxes over a helper
  entity. When a grid's rows grow with use (most overview and detail grids), give each attribute
  column a filter. A column with a filter keeps its `Attribute:`, or the filter shows "Unable to get
  filter store". When the request asks for a filter bar above the table, put the same widgets in the
  grid's `controlbar`, each linked to its column; filters in one bar combine with AND.
- **Buttons that change a grid's rows go in its header** (New, Delete selected, Mark paid): the
  grid's `controlbar`. It is not row-scoped: pass the grid's selection or a page parameter;
  `$currentObject` does not resolve there (CE0117). A button for one row stays in that row.
- **Only the old Data grid comes with New, Edit and Delete buttons.** A legacy grid (`-- Forms$DataGrid`
  in DESCRIBE) has them in its control bar; a Data grid 2 (every `datagrid` you write) has none. Add each
  to its `controlbar`: a microflow (`ACT_Order_New`, `ACT_Order_EditSelected(Order = $OrderOverview_OrdersGrid)`)
  or a page action (`create object Sales.Order then show page Sales.Order_NewEdit`).
- **A DateTime column shows the time when a form edits the time.** Data grid 2 shows a DateTime as a
  date only, so 10:00-11:00 reads as two equal dates. Show it through a dynamic text, with the
  `$currentObject/` path (a bare attribute is CE0117).

```sql
datagrid OrderOverview_OrdersGrid (DataSource: database from Sales.Order, Selection: single) {
  controlbar {
    textfilter OrderOverview_SearchFilter (attrchoice: linked, attributes: [Sales.Order.Number], DesignProperties: ('Spacing': ('margin-bottom': 'S')))
    actionbutton OrderOverview_NewOrderButton (Caption: 'New order', Action: call microflow Sales.ACT_Order_New, ButtonStyle: Primary,
      Icon: 'Atlas_Core.Atlas_Filled.add', DesignProperties: ('Spacing': ('margin-right': 'S', 'margin-bottom': 'S')))
    actionbutton OrderOverview_MarkPaidButton (Caption: 'Mark paid', Action: call microflow Sales.ACT_Order_MarkPaid(Order = $OrderOverview_OrdersGrid),
      Icon: 'Atlas_Core.Atlas_Filled.checkmark', DesignProperties: ('Spacing': ('margin-bottom': 'S')))
    dropdownfilter OrderOverview_StatusFilter (attrchoice: linked, attributes: [Sales.Order.Status], multiSelect: true)
  }
  column (Attribute: Number, Caption: 'Number') { textfilter OrderOverview_NumberFilter }
  column (Attribute: Status, Caption: 'Status')
  column (Attribute: Order_Customer/Name, Caption: 'Customer')
  column (Attribute: DeliverAt, Caption: 'Delivery', ShowContentAs: dynamicText, DynamicText: '{1}',
    DynamicTextParams: ({1} = formatDateTime($currentObject/DeliverAt, 'd MMM yyyy, HH:mm'))) { datefilter OrderOverview_DeliverAtFilter }
}
```

## Lists, totals and tabs

- **A list item with buttons is one row that does not wrap**: texts in a box on the left, buttons in one
  on the right. A text with `RenderMode: Paragraph` or `H4`-`H6` starts its own line: no margins needed.

```sql
listview MyJobs_JobsList (DataSource: database from Field.RepairJob) {
  container MyJobs_JobsCardBox (DesignProperties: ('Flex container': 'Horizontal (row)',
      'Align items X': 'Space between (only for horizontal containers)', 'Align items Y': 'Center',
      'Disable row wrap': ON, 'Spacing': ('padding': 'M'))) {
    container MyJobs_JobsInfoBox {
      dynamictext MyJobs_NumberText (Content: '{1}', RenderMode: H4, ContentParams: ({1} = Number))
      dynamictext MyJobs_StatusText (Content: 'Status {1}', RenderMode: Paragraph, ContentParams: ({1} = Status))
    }
    container MyJobs_JobsActionsBox {
      actionbutton MyJobs_OpenButton (Caption: 'Open', Action: show page Field.Job_Detail(Job = $currentObject),
        Icon: 'Atlas_Core.Atlas_Filled.view')
    }
  }
}
```

- **Totals are tiles.** A view that always holds one row (totals, no group by) is shown as tiles, not
  a list: a data view fed by a microflow, one `card` container a figure, in grid columns.
- **A list that must change after an action is sourced from the database or an association**, which
  refreshes; a microflow source runs only when the page opens, and its list keeps rows a button has deleted.
- **Stacked lists go in tabs.** Two or more lists (data grid, list view, gallery) one under another on
  a page go in one `tabcontainer`: one list a `tabpage`, the heading that stood over it as its
  `Caption:`. Not stacked: lists side by side in columns of one row, or a list already in a tab page. Two lists used
  at once (pick from one, fill the other) go side by side instead. On a phone or tablet page, an
  object's form with a list of its related objects under it goes in tabs too, the object's tab first.
  The widgets keep their names; a test clicks the tab (`.mx-name-<tab>`) before it reads its list.
- **A chart fits one screen.** Every chart (`barchart`, `columnchart`, `linechart`, `areachart`, `piechart`
  ...) gets `heightUnit: 'pixels', height: 360` (300-450) and `widthUnit: 'percentage', width: 100`, never
  the default: its height is a share of the width, taller than the screen on a wide window. A chart of
  the last N months, weeks or days has N bars, empty periods too (a group-by view drops them), labelled
  with text (a number, date or `'yyyy-MM'` label draws a date axis): N non-persistent rows built in the
  data-source microflow, oldest first, 0 when empty, labelled `formatDateTime($Start, 'MMM yyyy')`.

```sql
layoutgrid CustomerDetail_PageLayout { row { column (DesktopWidth: 12) {
  tabcontainer CustomerDetail_ListsTabs {
    tabpage CustomerDetail_OrdersTab (Caption: 'Orders') {
      datagrid CustomerDetail_OrdersGrid (DataSource: database from Sales.Order where [Sales.Order_Customer = $Customer]) { column (Attribute: Number, Caption: 'Number') }
    }
    tabpage CustomerDetail_InvoicesTab (Caption: 'Invoices') {
      datagrid CustomerDetail_InvoicesGrid (DataSource: database from Sales.Invoice where [Sales.Invoice_Customer = $Customer]) { column (Attribute: Number, Caption: 'Number') }
    }
  }
  barchart CustomerDetail_MonthsChart (widthUnit: 'percentage', width: 100, heightUnit: 'pixels', height: 360) {
    series CustomerDetail_MonthsSeries (dataSet: 'static', DataSource: database from Sales.MonthTotal, staticXAttribute: Label, staticYAttribute: Total, staticName: 'Revenue')
  }
} } }
```

## Buttons have icons

When you add an `actionbutton` or `linkbutton`, give it an icon from `Atlas_Core.Atlas_Filled` that
shows what it does (`Icon: 'Atlas_Core.Atlas_Filled.floppy-disk'`):

| The button | Icon |
|---|---|
| Back (`close page`) | `chevron-left` |
| Save / Cancel, Close / Delete, Remove | `floppy-disk` / `remove` / `trash-can` |
| New, Add / Edit / Open, View | `add` / `pencil` / `view` |
| Next, Move to ... / Approve, Submit / Reject | `arrow-right` / `checkmark` / `thumbs-down` |
| Send, Email / PDF / Invoice | `email` / `file-pdf` / `cash-payment-bill` |
| Download, Export / Upload, Import | `download-bottom` / `upload-bottom` |
| Search / Filter / Print / Refresh, Reset / Copy | `search` / `filter` / `print` / `refresh` / `copy` |
| Log out | `logout` |

Anything else: `DESCRIBE ICON COLLECTION Atlas_Core.Atlas_Filled` lists the names.

## Back, top left, on a page another page opens

When a page is opened from another page or a microflow (`show page`), its first widget is a **Back**
button, top left above the heading, or a detail page reached from a list is a dead end:
`actionbutton X_BackButton (Caption: 'Back', Action: close page, Icon: 'Atlas_Core.Atlas_Filled.chevron-left')`.
`close page` returns to wherever the user came from; never a `show page` back to a fixed page. A menu
or home page needs none, even when a flow shows it again; a pop-up closes with its X. When users sign
in, Back shares the top row with who is signed in: [signed-in-user.md](signed-in-user.md).

## When users sign in: menu and signed-in user

- **The menu** is the navigation profile's own, on the app's one layout: one menu for every role
  (Mendix hides what a role cannot open), grouped under sub-menus (Administration, business areas), an
  icon per item, different icons for what one role sees, every role's home page in it, Users for
  administrators, My account for everyone, Log out last. Never a row of buttons built into a layout. Every role that signs in includes `Administration.User`, and
  a role holds `Administration.Administrator`. When the app has sign-in, administrators start on a
  page of the app's own module. How, with the MDL: [menu.md](menu.md); read it
  before writing or changing the menu.
- **Who is signed in**, top right of every page (the login page and pop-ups aside, even when the request
  says every page), clicking through to My account: the entity, data-source microflow, snippet and top row
  are in [signed-in-user.md](signed-in-user.md); read it before the first page.

## The app starts every time

When the app has an after-startup microflow (a seed), it returns true on every path: false stops the
app, so a seed that returns false once its rows exist fails every restart after the first.

## Phone and offline

When the app has a phone, tablet or offline profile, read mxcli's `manage-navigation` (profiles, sync,
progressive web app); web phone pages list items as list-view cards, not a grid, under a one-row top bar.
A native app (the NativePhone profile) follows the `native-mobile` skill.
