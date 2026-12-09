# Drawings: the data model as Studio Pro draws it

The app-docs skill points here from its section 4. Read it before you draw a module.

## 4. Drawings

- Inline `<svg viewBox="0 0 940 H">`, boxes 200 wide on three columns (x = 20, 370, 720), rows 130-150 apart. Do
  **not** scale the `@Position` coordinates (spread over 1500+ px, or a generated grid that means nothing). Lay out
  by links instead: the central entity (the one most links point to) in the middle column, its children above or
  below it, small satellites (pictures, logs, tags) left and right. Entities without links: a `caption` "Not linked
  to others" and a row at the bottom.
- **It looks like Studio Pro's domain model**, so a Mendix developer reads it at once: the template's `--dm-*`
  colours (indigo entities, amber temporary ones, the blue generalization tag, grey lines with circled ends,
  association names in red-bordered boxes), a light and a dark set; never other colours in the drawing.
- **The key is visual, the behaviour is text.** The title block's last cell (`div.keycell` with `<b>Key</b>` and a
  `div.key`) shows one sample of each box kind the drawing uses, drawn with the same classes as the drawing, with a
  plain label ("Saved in the database", "Temporary, only while a page is open", "Image file (uploaded picture)"), and
  one sample line per kind of link with a real example ("1 ― * one Game has many Rows"; add "* ― *" only when the
  module has a many-to-many link). No legend sentences.
- Notes inside boxes in plain words: "temporary", "computed view", "uploaded picture", "login account".
- At most 12 boxes per drawing; split a bigger module by folder or cluster.
- A box (200 wide, `rx="3"`): a 26 px header row closed by a `hd` line, the entity icon (`rect.ico` 14×14 with
  `text.ico` "e") and the name (its link), then up to 6 attribute lines in mono written as Studio Pro lists them,
  `Name (Type)`: String, Integer, Long, Decimal, Boolean, Date and time, Enumeration, AutoNumber, Hashed string,
  Binary (combine same-typed ones: `Color1–Color4 (Integer)`, `Black, White (Integer)`; at most 31 characters a
  line), height `36 + 16 × lines`. Kinds: saved (`box`, `hd`, `ico`, `name`, `attr`); temporary or computed (`np` on
  all of them: the amber box and the dashed icon, plus an `attr note`); another module's record (`ext`, plus an
  `attr note` saying what it is). An entity that extends another (System.Image, System.FileDocument, System.User)
  carries the generalization tag above its box: `rect.gen` 14 high at y−17 with the parent's name in `text.gen`
  (leave 18 px above such a row); an image entity keeps its `attr note` "uploaded picture".
- A line per association from `show associations`; at each end a `circle.mult` (r 7, on the line, 12 px from the
  box) with the `text.mult` at its centre: Reference = `*` at the parent, `1` at the child (Owner `Both`: `1` at
  both); ReferenceSet = `*` at both. The name as `text.label` in a `rect.label` (the red border) above the middle of
  the line, 14 high, `6 × characters + 4` wide. Straight lines; one bend (`polyline`) when a line would cross a box.
  Names must fit the 150 px gap.
- Colours only through the template's tokens (`--paper --ink --quiet --rule --accent --sheet`, `--ok --warn`, the
  drawing's `--dm-*`); a new colour gets a light and a dark value with AA contrast. The page loads its three web fonts
  from Google Fonts and falls back to system fonts offline (the mx-codr panel and its PDF use copies it carries); no
  other external files. The only scripts are the template's two inline
  scripts: copy them byte for byte (the panel runs exactly these) and add none.
- **Theme switch** (System / Light / Dark, top right): the reader's override, kept in `localStorage` key
  `mxcodr-docs-theme`. Inside the mx-codr panel the panel keeps the reader's choice; without one it may start in its
  own theme.
