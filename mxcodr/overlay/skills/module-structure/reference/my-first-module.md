# MyFirstModule

The module-structure skill keeps the rule; here are the steps.

## MyFirstModule goes once the app has its own module

A new Mendix app starts with `MyFirstModule`: a `Home_Web` page, a `MyFirstLogic` microflow,
an image collection and a `User` module role. It is scaffolding. As soon as the app has a
module of its own with pages, remove it, so nothing in the app opens on the template's empty
home page and no role carries a module role that grants nothing:

```sql
create or modify page Shop.Admin_Home (Title: 'Administration', Layout: Atlas_Core.Atlas_Default, Url: 'admin-home') {
  -- what an administrator starts the day with, and a link to Users
};
grant view on page Shop.Admin_Home to Shop.Admin;
create or modify navigation Responsive
  home page Shop.Order_List
  home page Shop.Admin_Home for Administrator
  -- the other role homes and the menu, as before
;
alter user role Administrator drop module roles (MyFirstModule.User);
alter user role User drop module roles (MyFirstModule.User);
drop module MyFirstModule;
```

Order matters: re-point every `home page` and menu item first, move anything your pages or
flows use from `MyFirstModule` (an image, a flow) into your module, take `MyFirstModule.User`
out of every user role, then drop the module. Remove it from the scripts in `mdlsource/` too,
or a re-run brings it back. The administrators' role opens on a page of the app's own module,
never on `MyFirstModule.Home_Web` or an Administration page.

To see what still uses it before the drop: `./mxcli -p app.mpr -c "list references to MyFirstModule.Home_Web"`
(and the same for its other documents).
