---
name: native-mobile
description: "A native mobile app (Mendix Native, the NativePhone profile): when native and when a responsive web app, the NativePhone_ layouts, the Native Mobile Resources widget keywords to prefer (nativegallery, nativeswitch, nativeimage ...), the bottom bar with glyph icons, the anonymous access a native profile needs, how its requirements are tested when no browser can open its screens, and the errors only mx check reports. Use before planning a phone, mobile or native app, and before any native page, widget or NativePhone navigation."
---

# Native mobile apps

A native page runs in the Make It Native app or a built phone app, never in a browser. Widget syntax is in
mxcli's `create-page` and `custom-widgets` (its `reference/native-widgets.md`); profiles and offline sync in
`manage-navigation`.

## Native or responsive web

- **Native** when the request asks for it: a native or installed phone app, an app store, offline work on the
  device, or a device feature (barcode scan, signature, maps, push notifications).
- **Responsive web** when it says only "mobile", "on the phone" or "mobile-friendly": phone layouts in the
  browser, tested in the browser. In doubt ask; with nobody to ask, build web and say why in your summary.
- A native app keeps its web profile: administrators, account management and the test kit's sign-in run there.
  Web pages follow `spacing-and-layout`; native pages follow this skill.

## Pages and widgets

- **Layout** `Atlas_Core.NativePhone_Default` (top bar and bottom bar) for the main pages,
  `NativePhone_TopBarOnly` for sign-in and detail screens, `NativePhone_PopOver` for a pop-up,
  `NativePhone_FullPage` and `NativePhone_SideMenu` when asked. Not the web page's shape (one `layoutgrid` with
  `DesktopWidth` columns): widgets go straight on the page or in a `container`.
- **Prefer the native widget** over a core one wherever one fits: `nativegallery` for a list (its item slot is
  `template { }`, `phoneColumns:`), `nativeswitch` for a Boolean, `nativeslider`, `nativerangeslider`,
  `nativerating`, `nativebadge` for a status, `nativeprogressbar`, `nativefloatingactionbutton` for the main
  "add", `nativebottomsheet`, `nativelistviewswipe`, `nativeimage`, `nativebarcodescanner`, `nativesignature`,
  `nativemaps`, the charts (`nativebarchart`, `nativelinechart`, `nativepiedoughnutchart`). Core inputs
  (`dataview`, `textbox`, `textarea`, `datepicker`, `dynamictext`, `actionbutton`) work on native pages too.
  `./mxcli widget list -p App.mpr` lists all 39 `native…` keywords; when it lists none, run
  `./mxcli widget init -p App.mpr` once.
- **Never a web pluggable widget** (`datagrid`, `gallery`, `combobox`, `image`) on a native page, nor a native
  one on a web page.
- **Icons are glyphs**: `Icon: glyph <code>`, found with `./mxcli -p App.mpr -c "list glyphs like 'save'"`.

Passed `./mxcli check` and `mx check` with 0 errors (Mendix 11.12.1, Native Mobile Resources 12.3.0):

```sql
mdl 1;
create or modify page Tasks."Task_NewEdit" (
  Params: ( $Task: Tasks."Task" ),
  Title: 'Task',
  Layout: Atlas_Core.NativePhone_Default
) {
  dataview TaskNewEdit_TaskForm (DataSource: $Task) {
    textbox TaskNewEdit_TitleInput (Label: 'Title', Attribute: Title)
    datepicker TaskNewEdit_DueDatePicker (Label: 'Due', Attribute: DueDate)
    nativeswitch TaskNewEdit_DoneSwitch (booleanAttribute: IsDone, showLabel: true, label: 'Done')
    nativeslider TaskNewEdit_PrioritySlider (valueAttribute: Priority, minimumValue: '0', maximumValue: '5', stepSize: '1')
    actionbutton TaskNewEdit_SaveButton (Caption: 'Save', Action: save changes, ButtonStyle: Primary, Icon: glyph 57702)
  }
};
create or modify page Tasks."Task_Overview" (
  Title: 'Tasks',
  Layout: Atlas_Core.NativePhone_Default
) {
  nativegallery TaskOverview_TasksGallery (DataSource: database from Tasks."Task" where IsDone = false,
      phoneColumns: 1, onClick: show page Tasks."Task_NewEdit") {
    template {
      dynamictext TaskOverview_TitleText (Content: '{1}', ContentParams: ({1} = Title))
      nativebadge TaskOverview_TaskBadge (caption: 'Open')
    }
  }
};
create or modify page Tasks."Task_About" (
  Title: 'About',
  Layout: Atlas_Core.NativePhone_Default
) {
  nativeimage TaskAbout_LogoImage (datasource: 'imageUrl', imageUrl: 'https://example.com/logo.png',
    widthUnit: 'points', customWidth: 80, heightUnit: 'points', customHeight: 80)
};
create or modify navigation NativePhone
  home page Tasks."Task_Overview"
{
  menu item 'Tasks' ( OnClick: show page Tasks."Task_Overview", Icon: glyph 57430 )
  menu item 'About' ( OnClick: show page Tasks."Task_About", Icon: glyph 57478 )
};
```

## Navigation

`create or modify navigation NativePhone`: a home page (per role with `home page X for Role`) and a flat bottom
bar of `menu item`s, each `OnClick: show page` with `Icon: glyph <code>`; no sub-menus, no other action. A home
page on `NativePhone_Default` needs at least one item (CE6108). NativePhone is the one native profile mxcli
writes; hybrid profiles are not supported. Offline sync (`sync (...)`) is in `manage-navigation`.

## Sign-in and security

- **A native profile needs anonymous users** (CE6078 "Anonymous users must be enabled to use native navigation
  profile"). Here guest access is required, an exception to `app-security`'s guest advice, and the guest role
  still gets nothing beyond signing in: a non-persistent sign-in form, its two nanoflows and the sign-in page,
  which is its NativePhone home page. Its user role also takes `System.User` (CE0156). The script is in
  [reference/sign-in.md](reference/sign-in.md).
- A native profile is offline: `app-security`'s strict-mode exception for offline apps (Mendix before 11.12.5)
  applies.

## Testing

No browser opens a native screen, so the browser rule cannot hold for what only the phone shows. Each such
requirement still gets a spec in `tests/` that asserts its content on the server side, with the kit's means
that need no native screen:

- **What is stored**: `oql` after the server call the phone makes. It reads as administrator, so it shows the
  result, never who may see it.
- **A refusal**: sign in on the web profile (`signIn` waits for a home-page marker, so each phone role keeps a web
  home page) and attempt it as that role, `retrieveByIds` for a read. A refused synced change answers 200 and is
  not stored: assert on the data. A 560 "illegally add an object" is a malformed call, not a refusal.
- **Server logic no request reaches**: a microflow test (mxcli's `test-microflows`); a published service: `apiContext`.

Nanoflows run on the device: put a rule the server must enforce in an access rule or a microflow, and test it
there. Web pages of the same app keep the browser tests. In the `requirement -> test` table mark these rows
"server side", and say plainly in your summary that the native screens were not tested in a browser or on a device.

## Errors `./mxcli check` passes and the build refuses

| Code | Cause and fix |
|---|---|
| CE6089 | A native widget on a web page. (A web widget on a native page `./mxcli check` refuses: "is a web widget ... on a native page"; use the native widget, `staticimage` / `dynamicimage` for an image.) |
| CE0642 | A required native widget setting left unset (a gallery's data source, a slider's attribute). `./mxcli check` only warns ("is required and not set"): treat that warning as an error. |
| CE6086 | "Icon collection icons are not allowed on native pages": use `Icon: glyph <code>`. |
| "No image selected" | A `nativeimage` without its image (`datasource: 'imageUrl'` with `imageUrl:`, or an image). |
| CE6078 | No anonymous users with a native profile: see Sign-in and security. |
| CE4271 | "Version '6.0.0' of the module 'NanoflowCommons' is not compatible", shown only once a native page exists. List versions with `./mxcli marketplace versions 109515 --min-mendix <the app's version>` and, with the app stopped, run `./mxcli marketplace update 109515 -p App.mpr --module NanoflowCommons --to <newest listed> --no-baseline` (7.2.1 on 11.12.1). Without `--module` it finds no module; without `--no-baseline` it stops at "version not found". |
| CE6108 | A `NativePhone_Default` home page with an empty bottom bar: add menu items. |
