---
name: spacing-and-layout
description: "A finished-looking screen: Atlas Spacing instead of CSS (own SCSS only from theme variables), everything inside one layout grid, one layout for every page, a real navigation menu per role with icons and Log out last, Users and My account, a Back button top left on a page another page opens, who is signed in top right, an icon on every button, grids that filter themselves, long text in a text area, totals as tiles, stacked lists in tabs. Use before writing or altering any page, snippet, layout or menu."
---

# Spacing and layout

A screen can pass `mx check`, lint and every test and still look broken. Widget syntax is in mxcli's
`create-page` and `alter-page`; colour, type and branding in `atlas-design`; own SCSS in [reference/own-styles.md](reference/own-styles.md).
Each rule below in full, with its reasons and longer examples: `reference/structure-and-forms.md` (spacing,
structure, forms, inputs) and `reference/grids-and-lists.md` (grids, lists, charts, icons, Back).

## Spacing between widgets

**Widgets that share a line (buttons, link buttons, text, images, checkboxes) get `margin-right` between
them and the same `margin-bottom` on all of them**, through the **Spacing** design property, never `Class:`,
`Style:` or CSS. Values: **`None` `S` `M` `L`** only (`'XL'` fails `mx check` with CE6083). An inline widget
with a widget right under it gets `margin-bottom` (`S`, or `M` above a grid, list or card). Block widgets
(inputs in a data view, grids, lists, layout grids, containers, snippet calls, rows, columns) get none.

```sql
actionbutton InvoiceDetail_EditButton (Caption: 'Edit', Action: show page Sales.Invoice_Edit(Invoice = $Invoice),
  Icon: 'Atlas_Core.Atlas_Filled.pencil', DesignProperties: ('Spacing': ('margin-right': 'S', 'margin-bottom': 'S')))
```

## Structure: one layout grid, one layout

These are for web pages; a native page (an `Atlas_Core.NativePhone_` layout) follows the `native-mobile` skill.

- **Every widget of a page sits inside one `layoutgrid`**, the top row and heading too: it is the page's
  side margin and makes it responsive. Pop-ups are framed by their own padding.
- **One layout for every page that is not a pop-up** (`Atlas_Core.Atlas_Default` or `Atlas_Core.Atlas_TopBar`),
  picked at the start and given to every new page. Pop-ups, the login page and phone or tablet pages differ.
- **A heading on every page**: an `H1`-`H3` `dynamictext`, or one header snippet every page calls; the page
  `Title:` feeds only the browser tab.
- **A page a person navigates to has a URL** (`Url: 'orders'`, `Url: 'order/{Order/Id}'`); pop-ups and the
  login page have none.

```sql
layoutgrid InvoiceOverview_PageLayout {
  row { column (DesktopWidth: 12) {
    dynamictext InvoiceOverview_HeadingText (Content: 'Invoices', RenderMode: H2, DesignProperties: ('Spacing': ('margin-bottom': 'S')))
    datagrid InvoiceOverview_InvoicesGrid (DataSource: database from Sales.Invoice) {
      column (Attribute: Number, Caption: 'Number') { textfilter InvoiceOverview_NumberFilter }
    }
  } }
}
```

## Create and edit forms

- **Pop-up** when the form is the object's own fields in one column and fits a dialog: `Layout:
  Atlas_Core.PopupLayout` (type `ModalPopup`; never a `Popup` layout for a form), no `Url:`. **Full page**
  (the app's one layout) when it edits related objects too, needs tabs or a wide layout.
- A microflow that commits and closes a pop-up commits with `refresh` (`commit $Customer refresh;`), and a
  delete in a page flow deletes with `refresh`, or the list behind keeps the old rows.
- A form that differs for a new object uses a Boolean set in the create flow (`IsBeingCreated`), never
  `createdDate = empty`.

## Inputs, captions and what is shown

- **A long text gets a `textarea`**: over 500 characters, unlimited, or named like prose (Description, Notes).
- **Captions and labels are words**: `Caption: 'Due date'`, never `DueDate`.
- **Money and totals get a format**: `ContentParams: ({1} = Total format (decimalPrecision: 2, groupDigits:
  true))`; `formatDecimal` and a non-String `{1}` in a page's text are CE0117.
- **No `Visible: false` widgets**, and no test reads data through one.
- **A button that sets one status disappears once the object has it**: `Visible: $Invoice/Status !=
  Sales.InvoiceStatus.Sent`; "disabled" in the request: visible, with `DynamicClasses: ... 'disabled'`.
- **An alert, card or well style goes on a `container`** around the text, never on a `dynamictext`.

## Grids

- **A grid filters itself**: its own `textfilter`, `numberfilter`, `datefilter`, `dropdownfilter`, one per
  attribute column of a grid whose rows grow; a filtered column keeps its `Attribute:`. A filter bar above
  the table goes in the grid's `controlbar`, each filter linked to its column.
- **Buttons that change a grid's rows go in its `controlbar`**; pass the grid's selection, never
  `$currentObject` (CE0117). A button for one row stays in that row.
- **Only the old Data grid comes with New, Edit and Delete buttons.** A legacy grid (`-- Forms$DataGrid`
  in DESCRIBE) has them in its control bar; a Data grid 2 (every `datagrid` you write) has none. Add each
  to its `controlbar`: a microflow (`ACT_Order_New`, `ACT_Order_EditSelected(Order = $OrderOverview_OrdersGrid)`)
  or a page action (`create object Sales.Order then show page Sales.Order_NewEdit`).
- **A DateTime column whose time matters** shows it through a dynamic text with `formatDateTime($currentObject/...)`.

## Lists, totals and tabs

- **A list item with buttons is one row that does not wrap**: texts in a box on the left, buttons in one on
  the right (a horizontal flex container, space between, row wrap off).
- **Totals are tiles.** A view that always holds one row (totals, no group by) is shown as tiles, not
  a list: a data view fed by a microflow, one `card` container a figure, in grid columns.
- **A list that must change after an action is sourced from the database or an association**, which
  refreshes; a microflow source runs only when the page opens, and its list keeps rows a button has deleted.
- **Stacked lists go in tabs**: two or more lists one under another go in one `tabcontainer`, one list a
  `tabpage` captioned with its heading. Lists used together (pick from one, fill the other) go side by side.
- **A chart fits one screen**: `heightUnit: 'pixels', height: 360` and `widthUnit: 'percentage', width: 100`;
  a chart of the last N months has N bars, empty ones too, labelled with text.

## Buttons have icons

Every `actionbutton` and `linkbutton` gets an icon from `Atlas_Core.Atlas_Filled` (`Icon: 'Atlas_Core.Atlas_Filled.floppy-disk'`):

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

A page opened from another page or a microflow starts with a **Back** button, top left above the heading:
`actionbutton X_BackButton (Caption: 'Back', Action: close page, Icon: 'Atlas_Core.Atlas_Filled.chevron-left')`,
never a `show page` back to a fixed page. Menu and home pages need none; a pop-up closes with its X.

## When users sign in: menu and signed-in user

- **The menu** is the navigation profile's own, on the app's one layout: one menu for every role, grouped
  under sub-menus, an icon per item, every role's home page in it, Users for administrators, My account for
  everyone, Log out last. Never a row of buttons built into a layout. Every role that signs in includes
  `Administration.User`, a role holds `Administration.Administrator`, and administrators start on a page of
  the app's own module. Read [reference/menu.md](reference/menu.md) before writing or changing the menu.
- **Who is signed in**, top right of every page (the login page and pop-ups aside), clicking through to My
  account, sharing the top row with Back: read [reference/signed-in-user.md](reference/signed-in-user.md) before the first page.

## The app starts every time

An after-startup microflow (a seed) returns true on every path: false stops the app.

## Phone and offline

A phone, tablet or offline profile: read mxcli's `manage-navigation`; web phone pages list items as
list-view cards under a one-row top bar. A native app follows the `native-mobile` skill.

## Fixing an existing page

`alter page`'s `set` takes no `DesignProperties` map: `describe page` to a file, add the property,
`./mxcli check` and `./mxcli exec` it (`choose-edit-mode` for a page you did not write). Then look in
the browser, narrow too: a grid with more columns than a phone fits cuts content off sideways.
