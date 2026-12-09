# Recording the answers, in full

The requirements-interview skill states these rules in short in its section 3; here they are with their reasons.

## Why ask first

A short request ("make me an invoice chasing app") leaves most of the app open. Whatever you
guess there, the person corrects after you report it finished, and that is the most expensive
rework. Ask first, record the answers as requirements, then build them and keep a test for each
(skill `durable-tests`).

## The rules for each requirement

- **Keep what the request spells out.** A requirement is a paraphrase, and the details fall out of
  a paraphrase: a count ("exactly 8 characters", "last 6 weeks"), a bound (a quantity > 0), a
  format, a caption in quotes ("Add to cart"), a place ("a bar above the table"), a state
  ("disabled", not hidden), "unique", "default". Copy the words into the requirement and write its
  "checked when" so that it asserts them: the literal number or caption, never a value read back
  from the app's own data. "Do not simplify" and "literally" in a request are binding.
- **A departure is an assumption with its proof.** What the request says about a screen or a step
  is built as written. What you cannot build is recorded as `Assumed: ... because <the mx check or
  runtime error text>`; "simpler" or "it is hidden instead" is no proof.
- **Every number, limit and place the request names is its own requirement** ("one Employee, one
  Manager, two customers"; "a filter bar above the table"): what is not recorded is lost to the
  next session.
- **A feature that needs a key, an account or an outside service is built, not deferred**: build
  it to work with a stand-in when the key is missing (a template text for an AI draft, a mock for
  a service), read the key from a constant left empty, and record the key as an open question.

## Credit

The question format comes from Matt Pocock's `grilling` skill (github.com/mattpocock/skills, MIT).
