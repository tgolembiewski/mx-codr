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

A form with `nativeswitch` and `nativeslider`, a `nativegallery` list, a `nativeimage` and the bottom bar,
all passing `./mxcli check` and `mx check`: `reference/pages-example.md`; read it before your first native page.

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

No browser opens a native screen. Each requirement only the phone shows still gets a spec in `tests/` that
asserts on the server side: `oql` for what is stored, a refusal attempted as that role signed in on the web
profile (so each phone role keeps a web home page), a microflow test or `apiContext` for server logic. Mark
those rows "server side" in the `requirement -> test` table, and say in your summary that the native screens
were not tested in a browser or on a device. Nanoflows run on the device: a rule the server must enforce
goes in an access rule or a microflow. Each case in full, and what a refused sync answers: `reference/testing.md`.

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
