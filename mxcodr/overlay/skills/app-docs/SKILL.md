---
name: app-docs
description: "Write or update the app's documentation: one self-contained HTML file, docs/app-docs.html, with each app module's data model as a drawing, how the app is built, what to know and where to start, in the app's language, light and dark. Use when the person asks for the app documentation (the mx-codr panel's Generate or Update button, or their own words), and once docs/app-docs.html exists, at the end of every turn that changed the model. Not for README files, release notes or the project brain."
---

# App documentation

One HTML page a newcomer reads in ten minutes to know what the app is, where everything lives and where to start
reading. Every sentence comes from something you read in this turn: the model through `./mxcli`, or `docs/brain/`.
Never from memory, from names alone, or from what an app like this usually does. The value is what Studio Pro does
not show at a glance: how the parts connect, the rules, and the surprises.

## 0. When

- **Generate** only when the person asks. Never on your own, never as a side effect of another task.
- **Update** once `docs/app-docs.html` exists: at the end of every turn that changed the model, after your checks
  pass and before you report, update only the parts whose hash changed (section 6). A turn that changed nothing in the
  model leaves the file alone. Changes the person made in Studio Pro between turns count too: the fingerprint
  compares the whole saved model.

## 1. Gather the facts (read-only)

- **Before you write, read `reference/gather.md`**: the reads, module by module, that every sentence comes from
  (`show modules`, `show settings`, `describe module <M> --all`, navigation, security, the brain, the fingerprint;
  section 6 calls them steps 1-6).

**Check before you claim.** What a flow does is its body, not its doc comment: when they differ (a retrieve without
the owner filter the comment promises), describe the body and add the mismatch to Things to know. The "Calls" column
and every "always / every / only" sentence come from grep over the bodies (`call microflow`, `show page`,
`snippetcall`, `change $X (Status =`), never from doc comments or captions. Before you say who sees a widget or
when, find its `Visible:`, `DynamicClasses:` or the grant on what it calls.

## 2. Language

Write in the language of the captions users see (page titles, menu items, buttons); check it against `Default:` in
`show settings`. When they disagree, the captions win. Ignore module-role descriptions and brain entries: they are
often in the developer's language. Identifiers stay as they are; requirement text is quoted as recorded. Say in the
footer which language you chose and why.

## 3. Structure and limits

Copy `template.html` (beside this file) to `docs/app-docs.html` and fill it in. Before you do, read
`reference/sections.md`: the sections in order, what each holds, and the limits (prose under about 1300 words).

**Every Mendix name is a link** the mx-codr panel opens in Studio Pro: entities, microflows, nanoflows, pages,
snippets, enumerations and module roles, in text, tables and the drawing, as the template's top comment shows
(`<a class="mx" href="#" data-mx="Module.Name" data-kind="entity">`; `data-kind` one of entity, microflow,
nanoflow, page, snippet, enumeration, role). `data-mx` is always the qualified name from the model.

## 3a. How to write

- Short, direct sentences in the active voice, each carrying a fact from the model.
- None of these: em-dash asides, "not X but Y", a colon that sets up a reveal, scare quotes, "worth noting",
  "seamless", "robust", "leverage", "delve", lists of three for rhythm, a closing sentence that repeats the paragraph.
- Section names exactly: Data model, How it is built, Things to know, Where to start, Requirements (translated).
- Mendix names in `<code>` inside their link, as they are. Captions users see in **bold**.
- No modelling jargon for the reader: say "saved in the database", "temporary, only while a page is open", "uploaded
  picture", "one Game has many Rows", "not linked to others"; never "persistent", "non-persistent", "specialises",
  "generalisation", "cardinality", "association". The names of the documents themselves stay as they are.
- Name the document that proves a claim ("the retrieve in `DS_WinCounter` has no owner filter"), never a vague
  subject ("some flows").

## 4. Drawings

- **Before you draw, read `reference/drawings.md`**: Studio Pro's look (boxes, colours, multiplicities, the
  generalization tag), the visual key, at most 12 boxes, the template's colour tokens and scripts, the theme switch.

## 5. Never include

What anyone sees in Studio Pro in one click without insight (every attribute, every widget, activity lists);
constant values, URLs of configurations, passwords (also the ones written in doc comments), keys; personal data from
the database or the brain; anything you did not read.

## 6. Fingerprint and updates

- Put the JSON line of `fingerprint.mjs` in `<meta name="mxcodr-docs" content='...'>`. Each section carries the
  part it was written from: `data-src="module:<M>"`, `"app"` (header), `"brain"` (requirements), `"all"` (how it is
  built, things to know, where to start), with that part's `data-hash` (`overall` for `"all"`).
- **Update**: `node <this skill's folder>/fingerprint.mjs -p <app>.mpr --check docs/app-docs.html` names the parts
  that differ. For each, gather only that part again (step 3 for that module, 4 for `app`, 5 for `brain`) and
  rewrite the sections with that `data-src`, plus the lines in How it is built, Things to know and Where to start
  that mention what changed. Then the new meta and hashes. Never rewrite an unchanged section. `"current": true`
  with `"mxcli": true` (another mxcli version, the same saved model): only the new meta and hashes, no text. Parts
  `["model"]` (the model changed and the page was written with another mxcli, so the parts cannot be told): write
  everything again. A passage with an open or answered comment (section 7) stays word for word
  unless the part it was written from changed; then rewrite it and answer the comment with what changed.

## 7. Comments

When the person asks you to work on their comments: `reference/comments.md`.

## 8. Check before you report

- Every document named, and every `data-mx`, exists in the model (grep the step 3 file or `describe` it).
- The fingerprint again: its `overall` equals the meta (nothing changed while you wrote).
- Screenshot it in light and dark, and dark with `data-theme="light"` on `<html>`, with your own headless Chromium
  (`chromium.launch()` from the Playwright library, `colorScheme` per context), never the `playwright-cli` browser
  the app's tests share. Check: readable drawing, body background follows the theme, no horizontal scroll, no
  request leaves the file except the three Google Fonts files. Look at the screenshots; fix what they show once.
