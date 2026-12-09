# The sections of the page, in order

The app-docs skill points here from its section 3: what each section holds, and its limits.

Copy `template.html` (beside this file) to `docs/app-docs.html`, read its top comment for the markup, and fill it in
this order. Prose outside the drawings: under about 1300 words.

1. **Header**: the mx-codr logo and wordmark exactly as in the template (never redraw or recolour it), the app name
   (navigation `app title`) as the title, "App documentation" (translated) under it, two or three short sentences
   on what the app does and for whom, the generated line, the numbered section links (drop Requirements with its
   section).
2. **Data model**, per app module `<section id="model-<Module>">`: the drawing (section 4) with its title block
   (drawing name, entities shown and saved, associations, sheet, key); then a plain paragraph on what deleting takes
   with it and what the app refuses to delete (`on delete`), e.g. "When a game is deleted, its rows are deleted
   with it."; a table of the saved entities: what it holds (from its doc), up to 5 key attributes (skip technical
   ones and say so once), who can see it in plain words. Temporary helpers go in one small table grouped by what
   uses them. A module with 1-2 entities: a paragraph, no drawing. Marketplace modules: one line.
3. **How it is built**: roles with home page and what each can do (a table at 3+ roles); navigation in one
   paragraph; the life cycle if there is one (the status values in order, in a sentence); key flows (at most 8, a
   table: flow, what it does for the user, what it calls); validation rules; reports; integrations (a table:
   service, direction and access, what it carries); startup, jobs and constants (names only). Short side facts (a
   URL, demo users, constant names) go in a `.margin` note beside their paragraph.
4. **Things to know** (`ol.known`): at most 6 points a newcomer would otherwise learn the hard way: comment/body
   mismatches, data that reaches the browser, missing schedules, anonymous endpoints, duplicated rules or links,
   seeding in production.
5. **Where to start** (`table.path`): 6-9 rows of step, documents to open, why; then "Where to change" as a table of
   the 3 most likely changes and the documents to edit.
6. **Requirements**, only when `docs/brain/plan/` holds requirements (else drop the section and its link): one row
   each: its number (`R7`) or, without one, its brain id; the text; the documents its anchors point at; `built` or
   `planned` from `brain plan`. When two requirements contradict each other, say which one the model follows.
