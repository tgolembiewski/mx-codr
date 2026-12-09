# Gathering the facts, step by step

The app-docs skill points here from its section 1. All read-only.

1. `./mxcli -p <app>.mpr --json -c "show modules"`: the **app modules** are the rows with an empty `Source`, minus
   `System`. The rest are Marketplace: one line, name + version. The count columns (PubREST, PubOData, ConOData,
   Constants, Workflows, JavaActions, ...) say which queries in step 4 are worth running.
2. `./mxcli -p <app>.mpr -c "show settings"`: default language, after-startup microflow.
3. Per app module, save `./mxcli describe module <M> --all -p <app>.mpr` to a file outside the app (it can be
   thousands of lines) and read it with grep:
   - every entity with its `/** doc */`, kind (saved, temporary, view) and its `grant` lines; every `association`
     with its `on delete` clause;
   - every flow, page and snippet with its doc comment and `folder`;
   - the **bodies** of the key flows only: the after-startup flow, the `ACT_` flows that pages and menus call, and
     the flows those call.
4. `./mxcli -p <app>.mpr -c "<stmt>"`: `describe navigation`, `show project security`, `show demo users`,
   `show scheduled events`, `show associations in <M>` (also those to other modules), and `describe user role
   <Role>` for each name in `show user roles` (only describe gives the module roles). Where step 1 counts are
   non-zero, the published and consumed services: they are in the step 3 file.
5. `./mxcli brain plan -p <app>.mpr` and the files in `docs/brain/` when it exists.
6. `node <this skill's folder>/fingerprint.mjs -p <app>.mpr`: the hashes for the stale marker (one JSON line).
