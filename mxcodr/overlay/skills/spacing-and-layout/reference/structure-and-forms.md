# Spacing, structure, forms and inputs, in full

The spacing-and-layout skill states these rules in short; here they are with their reasons and examples.

## Spacing between widgets

**When widgets share a line, give them `margin-right` between them and the same `margin-bottom` on
all of them.** Inline means buttons, link buttons, paragraph text, images, checkboxes: Atlas puts
them on one line, and that line wraps when the window narrows.

```sql
actionbutton InvoiceDetail_EditButton (Caption: 'Edit', Action: show page Sales.Invoice_Edit(Invoice = $Invoice),
  Icon: 'Atlas_Core.Atlas_Filled.pencil', DesignProperties: ('Spacing': ('margin-right': 'S', 'margin-bottom': 'S')))
actionbutton InvoiceDetail_SendButton (Caption: 'Send', Action: call microflow Sales.ACT_Invoice_Send(Invoice = $Invoice),
  Icon: 'Atlas_Core.Atlas_Filled.email', DesignProperties: ('Spacing': ('margin-bottom': 'S')))
```

Without `margin-right` the buttons touch; with `margin-bottom` on one only they sit out of line. That is
Studio Pro's own **Spacing** design property, not `Class:`, `Style:` or custom CSS.

- Sides: `margin-top|right|bottom|left`, the same as `padding-`; on any widget, row or column.
- Values: **`None` `S` `M` `L`** only. Atlas Core defines nothing else; `mxcli check` accepts `'XL'`
  and `mx check` then fails with CE6083 "Design property Spacing is not supported by your theme".
- **An inline widget with a widget right under it gets `margin-bottom`**: a button, link button, heading,
  text, image, checkbox, a filter on its own line (a `controlbar`'s, not a column's; example under Grids).
  `S`, or `M` above a grid, list or card from outside it. Atlas gives them no vertical margin: they touch.

Block widgets carry the theme's spacing; margins on them make it worse: inputs in a data view, `datagrid`,
`listview`, `gallery`, `layoutgrid`, `container`, `snippetcall`, a grid row or column, a footer or header.

## Structure: one layout grid, one layout

The layout grid, the one layout, the menu and the icon-collection icons in this skill are for web pages. A native
page (an `Atlas_Core.NativePhone_` layout) follows the `native-mobile` skill: not the web grid shape, no web layout,
a bottom bar instead of a menu, glyph icons.

**When you place widgets on a page, put them all inside one `layoutgrid`,** the top row and heading too. The grid
makes the screen responsive (column widths put two things side by side on a desktop and stack them on
a phone), and it is the page's side margin: the Atlas_Core layouts add none, so a widget placed
straight on the page sits against the menu and the window edge. Pop-ups are framed by their own padding.

```sql
layoutgrid InvoiceOverview_PageLayout {
  row {
    column (DesktopWidth: 8) {
      dynamictext InvoiceOverview_HeadingText (Content: 'Invoices', RenderMode: H2, DesignProperties: ('Spacing': ('margin-bottom': 'S')))
    }
  }
  row {
    column (DesktopWidth: 12) {
      datagrid InvoiceOverview_InvoicesGrid (DataSource: database from Sales.Invoice) {
        column (Attribute: Number, Caption: 'Number') { textfilter InvoiceOverview_NumberFilter }
      }
    }
  }
}
```

**One layout for every page that is not a pop-up**: two layouts make the menu change shape as the user
moves. Pick it at the start, `Atlas_Core.Atlas_Default` (sidebar, hamburger on a phone) or
`Atlas_Core.Atlas_TopBar` for a top bar, and give every new page that `Layout:`, a template home page
too. Pop-ups, the login page and phone or tablet pages differ on purpose. To move existing pages:
`alter pages in Sales set layout = Atlas_Core.Atlas_Default where layout = Atlas_Core.Atlas_TopBar;`,
and the same `Layout:` in the scripts that create them, or a re-run moves them back.

**A heading on a page.** The page `Title:` feeds only the browser tab: a page with no heading widget
opens unlabelled. Either an `H1`-`H3` `dynamictext` in each page, or one header snippet every page calls
(see `reuse-and-snippets`), one way per app. A header the request puts on every page includes pop-ups;
the signed-in bar and sign-out never do: a pop-up opens over a page that already shows them.

**A page a person navigates to has a URL** (`Url: 'orders'`), so it can be bookmarked, shared and
reloaded; a page with an object parameter carries it, `Url: 'order/{Order/Id}'`. Pop-ups, the login
page and pages whose parameter cannot sit in a URL have none.

## Create and edit forms: pop-up or full page

**Pop-up** when the form is the object's own fields and fits a dialog without scrolling: one data view,
its inputs in one column, no grid, list, tabs or nested data view, no wide free text; it opens over the
list the user came from. **Full page** when the object is edited with related objects (a header with its
lines, a record with its attachments), the form needs tabs or a wide layout, or Save is out of sight.

```sql
create or modify page Sales.Customer_NewEdit (
  Params: ( $Customer: Sales.Customer ), Title: 'Edit customer',
  Layout: Atlas_Core.PopupLayout, PopupWidth: 600, PopupResizable: true
) {
  layoutgrid CustomerNewEdit_FormLayout {
    row {
      column (DesktopWidth: AutoFill) {
        dataview CustomerNewEdit_CustomerForm (DataSource: $Customer) {
          textbox CustomerNewEdit_NameInput (Label: 'Name', Attribute: Name)
          textarea CustomerNewEdit_NotesInput (Label: 'Notes', Attribute: Notes)
          footer {
            actionbutton CustomerNewEdit_SaveButton (Caption: 'Save', Action: save changes close page, ButtonStyle: Primary,
              Icon: 'Atlas_Core.Atlas_Filled.floppy-disk')
          }
        }
      }
    }
  }
};
```

- A pop-up uses a layout of type `ModalPopup` (`Atlas_Core.PopupLayout`), which blocks the screen
  behind it; type `Popup` is not modal, never for a form (`SHOW LAYOUTS`, column Type). A full page
  uses the app's one layout. Only the layout differs; Save and Cancel close it either way.
- No `Url:` on a pop-up. `PopupWidth` / `PopupHeight` are optional (600 x 600) and case-sensitive.
- When Save runs a microflow that commits and closes the pop-up, commit with `refresh`
  (`commit $Customer refresh;`), or the list behind it shows the change only after a reload; the same
  for a delete in a page flow (`delete $Customer refresh;`), or the grid keeps the row.
- A form that differs for a new object (login fields only on create) cannot test `createdDate = empty`:
  the system sets it at create. Set a Boolean such as `IsBeingCreated` in the create flow, clear it on save.

## Inputs, captions and what is shown

- **A long text gets a text area**, a `textbox` is one line that scrolls sideways and loses line breaks: an attribute
  over 500 characters or unlimited (a bare `String`), or one named like prose (Description, Notes, Comment, Reason), is edited in a `textarea`.
- **Captions and labels are words**: `Caption: 'Due date'`, never the attribute name `DueDate`.
- **Money and totals get a format**: on a page, bind the attribute, `ContentParams: ({1} = Total format (decimalPrecision: 2,
  groupDigits: true))`. `formatDecimal(x, '#,##0.00')` and a non-String `{1}` are CE0117 in a page's text (fine in a microflow).
- **A widget nobody can see proves nothing.** No `Visible: false` widgets on a page, and no test reads
  data through one; show it, or drop it and check the data in the test.
- **A button that sets one status disappears once the object has it** (Send sets Sent, Finish sets
  Finished): `set (Visible: $Invoice/Status != Sales.InvoiceStatus.Sent) on InvoiceDetail_SendButton`
  in `alter page`, the same `Visible:` in the create script, and the flow checks the status too.
  "Disabled" in the request: keep it visible, `DynamicClasses: if $currentObject/Status =
  Sales.InvoiceStatus.Sent then 'disabled' else ''` (Atlas `.btn.disabled` stops the click; the flow refuses too).
- **An alert, card or well style goes on a container**, the text inside it: on a `dynamictext` the
  class lands on an inline span, so the box lies over the line below. A `badge` stays on the text.

```sql
container OrderDetail_CancelNoticeBox (Class: 'alert alert-danger',
  Visible: $Order/Status = Sales.OrderStatus.Cancelled,
  DesignProperties: ('Spacing': ('margin-bottom': 'M'))) {
  dynamictext OrderDetail_CancelNoticeText (Content: 'This order was cancelled.')
}
```
