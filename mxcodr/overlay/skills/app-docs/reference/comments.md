# Comments on the page

The app-docs skill points here from its section 7. Read it when the person asks you to work on their comments.

## 7. Comments

The person comments on passages in the mx-codr panel; the comments are in `docs/app-docs.comments.json`, each with
`id`, `quote` (the passage), `before`/`after` (the text around it), `src` and `section` (where), `note`, `status`, and a
`thread` of earlier answers and replies. A request to fix comments names them by id.

1. Read the file. Work on the comments with `status: "open"` only, and in the page only on their passages (find each
   by `quote` with `before` and `after` in its `section`). Leave every other sentence as it is.
2. Check what the note asks for against the model, as in section 1. Where it is right, rewrite the passage (same
   writing rules, links on every name) and set the comment's `status` to `"resolved"`.
3. Where the note contradicts the model (it asks for something the model does not do or have), do not change the text:
   set `status` to `"answered"`, `reply` to one or two sentences naming the document that shows it, and `answeredAt`
   to the time. A reply in `thread` from the person is part of the note: read it before you decide.
4. Write the file back whole, valid JSON, every other field and comment unchanged; never delete a comment. Then the
   meta and hashes as in section 6.
